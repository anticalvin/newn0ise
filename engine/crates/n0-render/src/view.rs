//! Rust/WebGPU scene view: terrain (vertex-pulled from the engine's height buffer), sea and instanced grass drawn in three
//! draw calls per frame with a depth buffer. It takes the camera as one view-projection matrix, so it can follow the three.js
//! camera; uploads happen only when the terrain, paint mask or grass instances actually changed.
use bytemuck::{Pod, Zeroable};
use n0_scene::terrain::{N, PN, W};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use wgpu::util::DeviceExt;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct Uniforms {
    vp: [f32; 16],
    cam: [f32; 4],
    sun: [f32; 4],
    params: [f32; 4],
}
const GRASS_MAX: usize = 9000;
const DEPTH: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;

pub struct Stats {
    pub draw_calls: u32,
    pub triangles: u32,
    pub gpu_ms: f64,
    pub frames: u64,
}

pub struct View {
    device: wgpu::Device,
    queue: wgpu::Queue,
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    depth: wgpu::TextureView,
    ubuf: wgpu::Buffer,
    hbuf: wgpu::Buffer,
    paint: wgpu::Texture,
    bind: wgpu::BindGroup,
    terrain: wgpu::RenderPipeline,
    water: wgpu::RenderPipeline,
    grass: wgpu::RenderPipeline,
    idx: wgpu::Buffer,
    idx_count: u32,
    gverts: wgpu::Buffer,
    gidx: wgpu::Buffer,
    gmats: wgpu::Buffer,
    gcols: wgpu::Buffer,
    gcount: u32,
    ts: Option<(wgpu::QuerySet, wgpu::Buffer, wgpu::Buffer)>,
    gpu_ms: Arc<Mutex<f64>>,
    pending: Arc<AtomicBool>,
    pub frames: u64,
    pub adapter_info: String,
}

impl View {
    pub async fn new(
        target: wgpu::SurfaceTarget<'static>,
        width: u32,
        height: u32,
    ) -> Result<View, String> {
        let instance = wgpu::Instance::new(&wgpu::InstanceDescriptor {
            backends: wgpu::Backends::PRIMARY,
            ..Default::default()
        });
        let surface = instance
            .create_surface(target)
            .map_err(|e| format!("surface: {e}"))?;
        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                compatible_surface: Some(&surface),
                force_fallback_adapter: false,
            })
            .await
            .ok_or("no WebGPU adapter for the canvas")?;
        let want = wgpu::Features::TIMESTAMP_QUERY & adapter.features();
        let (device, queue) = adapter
            .request_device(
                &wgpu::DeviceDescriptor {
                    label: Some("n0-view"),
                    required_features: want,
                    required_limits: adapter.limits(),
                    memory_hints: wgpu::MemoryHints::Performance,
                },
                None,
            )
            .await
            .map_err(|e| format!("device: {e}"))?;
        let format = surface.get_capabilities(&adapter).formats[0];
        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format,
            width: width.max(1),
            height: height.max(1),
            present_mode: wgpu::PresentMode::Fifo,
            desired_maximum_frame_latency: 2,
            alpha_mode: wgpu::CompositeAlphaMode::Auto,
            view_formats: vec![],
        };
        surface.configure(&device, &config);
        let depth = Self::depth_view(&device, config.width, config.height);
        let ubuf = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("u"),
            size: std::mem::size_of::<Uniforms>() as u64,
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let hbuf = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("h"),
            size: (W * W * 4) as u64,
            usage: wgpu::BufferUsages::STORAGE | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let paint = device.create_texture(&wgpu::TextureDescriptor {
            label: Some("paint"),
            size: wgpu::Extent3d {
                width: PN as u32,
                height: PN as u32,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });
        let smp = device.create_sampler(&wgpu::SamplerDescriptor {
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            ..Default::default()
        });
        let e = |binding, ty, vis| wgpu::BindGroupLayoutEntry {
            binding,
            visibility: vis,
            ty,
            count: None,
        };
        let vf = wgpu::ShaderStages::VERTEX | wgpu::ShaderStages::FRAGMENT;
        let bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: None,
            entries: &[
                e(
                    0,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Uniform,
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                    vf,
                ),
                e(
                    1,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Storage { read_only: true },
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                    wgpu::ShaderStages::VERTEX,
                ),
                e(
                    2,
                    wgpu::BindingType::Texture {
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                        view_dimension: wgpu::TextureViewDimension::D2,
                        multisampled: false,
                    },
                    wgpu::ShaderStages::FRAGMENT,
                ),
                e(
                    3,
                    wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                    wgpu::ShaderStages::FRAGMENT,
                ),
            ],
        });
        let pv = paint.create_view(&Default::default());
        let bind = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None,
            layout: &bgl,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: ubuf.as_entire_binding(),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: hbuf.as_entire_binding(),
                },
                wgpu::BindGroupEntry {
                    binding: 2,
                    resource: wgpu::BindingResource::TextureView(&pv),
                },
                wgpu::BindGroupEntry {
                    binding: 3,
                    resource: wgpu::BindingResource::Sampler(&smp),
                },
            ],
        });
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("scene"),
            source: wgpu::ShaderSource::Wgsl(include_str!("scene.wgsl").into()),
        });
        let pl = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: None,
            bind_group_layouts: &[&bgl],
            push_constant_ranges: &[],
        });
        let mk = |label: &str,
                  vs: &str,
                  fs: &str,
                  buffers: &[wgpu::VertexBufferLayout],
                  blend: Option<wgpu::BlendState>,
                  depth_write: bool,
                  cull: Option<wgpu::Face>| {
            device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some(label),
                layout: Some(&pl),
                vertex: wgpu::VertexState {
                    module: &module,
                    entry_point: Some(vs),
                    compilation_options: Default::default(),
                    buffers,
                },
                fragment: Some(wgpu::FragmentState {
                    module: &module,
                    entry_point: Some(fs),
                    compilation_options: Default::default(),
                    targets: &[Some(wgpu::ColorTargetState {
                        format,
                        blend,
                        write_mask: wgpu::ColorWrites::ALL,
                    })],
                }),
                primitive: wgpu::PrimitiveState {
                    topology: wgpu::PrimitiveTopology::TriangleList,
                    cull_mode: cull,
                    ..Default::default()
                },
                depth_stencil: Some(wgpu::DepthStencilState {
                    format: DEPTH,
                    depth_write_enabled: depth_write,
                    depth_compare: wgpu::CompareFunction::Less,
                    stencil: Default::default(),
                    bias: Default::default(),
                }),
                multisample: Default::default(),
                multiview: None,
                cache: None,
            })
        };
        let gv = [
            wgpu::VertexBufferLayout {
                array_stride: 20,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32x2],
            },
            wgpu::VertexBufferLayout {
                array_stride: 64,
                step_mode: wgpu::VertexStepMode::Instance,
                attributes: &wgpu::vertex_attr_array![2 => Float32x4, 3 => Float32x4, 4 => Float32x4, 5 => Float32x4],
            },
            wgpu::VertexBufferLayout {
                array_stride: 12,
                step_mode: wgpu::VertexStepMode::Instance,
                attributes: &wgpu::vertex_attr_array![6 => Float32x3],
            },
        ];
        let terrain = mk("terrain", "vs_terrain", "fs_terrain", &[], None, true, None);
        let water = mk(
            "water",
            "vs_water",
            "fs_water",
            &[],
            Some(wgpu::BlendState::ALPHA_BLENDING),
            false,
            None,
        );
        let grass = mk("grass", "vs_grass", "fs_grass", &gv, None, true, None);
        let mut ix: Vec<u32> = Vec::with_capacity(N * N * 6);
        for j in 0..N {
            for i in 0..N {
                let a = (j * W + i) as u32;
                let (b, c, d) = (a + 1, a + W as u32, a + W as u32 + 1);
                ix.extend_from_slice(&[a, c, b, b, c, d]);
            }
        }
        let idx = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("idx"),
            contents: bytemuck::cast_slice(&ix),
            usage: wgpu::BufferUsages::INDEX,
        });
        // three crossed quads, same shape as Grass in nature.js
        let (mut gvx, mut gix): (Vec<f32>, Vec<u16>) = (vec![], vec![]);
        for q in 0..3 {
            let a = q as f32 * std::f32::consts::PI / 3.0;
            let (cx, cz) = (a.cos() * 0.5, a.sin() * 0.5);
            let b = (gvx.len() / 5) as u16;
            gvx.extend_from_slice(&[
                -cx, 0.0, -cz, 0.0, 1.0, cx, 0.0, cz, 1.0, 1.0, -cx, 0.85, -cz, 0.0, 0.0, cx, 0.85,
                cz, 1.0, 0.0,
            ]);
            gix.extend_from_slice(&[b, b + 1, b + 2, b + 1, b + 3, b + 2]);
        }
        let gverts = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("gv"),
            contents: bytemuck::cast_slice(&gvx),
            usage: wgpu::BufferUsages::VERTEX,
        });
        let gidx = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("gi"),
            contents: bytemuck::cast_slice(&gix),
            usage: wgpu::BufferUsages::INDEX,
        });
        let gmats = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("gm"),
            size: (GRASS_MAX * 64) as u64,
            usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let gcols = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("gc"),
            size: (GRASS_MAX * 12) as u64,
            usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let ts = want.contains(wgpu::Features::TIMESTAMP_QUERY).then(|| {
            (
                device.create_query_set(&wgpu::QuerySetDescriptor {
                    label: None,
                    ty: wgpu::QueryType::Timestamp,
                    count: 2,
                }),
                device.create_buffer(&wgpu::BufferDescriptor {
                    label: None,
                    size: 16,
                    usage: wgpu::BufferUsages::QUERY_RESOLVE | wgpu::BufferUsages::COPY_SRC,
                    mapped_at_creation: false,
                }),
                device.create_buffer(&wgpu::BufferDescriptor {
                    label: None,
                    size: 16,
                    usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST,
                    mapped_at_creation: false,
                }),
            )
        });
        let info = adapter.get_info();
        Ok(View {
            device,
            queue,
            surface,
            config,
            depth,
            ubuf,
            hbuf,
            paint,
            bind,
            terrain,
            water,
            grass,
            idx,
            idx_count: (N * N * 6) as u32,
            gverts,
            gidx,
            gmats,
            gcols,
            gcount: 0,
            ts,
            gpu_ms: Arc::new(Mutex::new(-1.0)),
            pending: Arc::new(AtomicBool::new(false)),
            frames: 0,
            adapter_info: format!("{:?} {}", info.backend, info.name),
        })
    }
    fn depth_view(d: &wgpu::Device, w: u32, h: u32) -> wgpu::TextureView {
        d.create_texture(&wgpu::TextureDescriptor {
            label: Some("depth"),
            size: wgpu::Extent3d {
                width: w,
                height: h,
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: DEPTH,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        })
        .create_view(&Default::default())
    }
    pub fn resize(&mut self, w: u32, h: u32) {
        let (w, h) = (w.max(1), h.max(1));
        if w == self.config.width && h == self.config.height {
            return;
        }
        self.config.width = w;
        self.config.height = h;
        self.surface.configure(&self.device, &self.config);
        self.depth = Self::depth_view(&self.device, w, h);
    }
    pub fn upload_heights(&self, h: &[f32]) {
        self.queue
            .write_buffer(&self.hbuf, 0, bytemuck::cast_slice(h));
    }
    pub fn upload_paint(&self, rgba: &[u8]) {
        self.queue.write_texture(
            self.paint.as_image_copy(),
            rgba,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(PN as u32 * 4),
                rows_per_image: Some(PN as u32),
            },
            wgpu::Extent3d {
                width: PN as u32,
                height: PN as u32,
                depth_or_array_layers: 1,
            },
        );
    }
    pub fn upload_grass(&mut self, mats: &[f32], cols: &[f32], count: usize) {
        let n = count.min(GRASS_MAX);
        self.gcount = n as u32;
        self.queue
            .write_buffer(&self.gmats, 0, bytemuck::cast_slice(&mats[..n * 16]));
        self.queue
            .write_buffer(&self.gcols, 0, bytemuck::cast_slice(&cols[..n * 3]));
    }
    pub fn stats(&self) -> Stats {
        Stats {
            draw_calls: 3,
            triangles: (N * N * 2) as u32 + 2 + self.gcount * 6,
            gpu_ms: *self.gpu_ms.lock().unwrap(),
            frames: self.frames,
        }
    }

    /// Draw one frame. `vp` is the three.js camera's projection * view (column-major, clip z -1..1).
    pub fn render(
        &mut self,
        vp: &[f32],
        cam: [f32; 3],
        time: f32,
        water: f32,
    ) -> Result<(), String> {
        if vp.len() != 16 {
            return Err("view_proj needs 16 floats".into());
        }
        let mut u = Uniforms {
            vp: [0.0; 16],
            cam: [cam[0], cam[1], cam[2], 0.0],
            sun: [0.45, 0.75, 0.3, 0.0],
            params: [time, water, 0.0016, 0.0],
        };
        u.vp.copy_from_slice(vp);
        let l = (u.sun[0] * u.sun[0] + u.sun[1] * u.sun[1] + u.sun[2] * u.sun[2]).sqrt();
        for k in 0..3 {
            u.sun[k] /= l;
        }
        self.queue
            .write_buffer(&self.ubuf, 0, bytemuck::bytes_of(&u));
        let frame = match self.surface.get_current_texture() {
            Ok(f) => f,
            Err(e) => {
                self.surface.configure(&self.device, &self.config);
                return Err(format!("surface: {e}"));
            }
        };
        let view = frame.texture.create_view(&Default::default());
        let mut enc = self.device.create_command_encoder(&Default::default());
        {
            let tw = self
                .ts
                .as_ref()
                .map(|(q, _, _)| wgpu::RenderPassTimestampWrites {
                    query_set: q,
                    beginning_of_pass_write_index: Some(0),
                    end_of_pass_write_index: Some(1),
                });
            let mut p = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("view"),
                timestamp_writes: tw,
                occlusion_query_set: None,
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &view,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(wgpu::Color {
                            r: 0.55,
                            g: 0.70,
                            b: 0.86,
                            a: 1.0,
                        }),
                        store: wgpu::StoreOp::Store,
                    },
                })],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                    view: &self.depth,
                    depth_ops: Some(wgpu::Operations {
                        load: wgpu::LoadOp::Clear(1.0),
                        store: wgpu::StoreOp::Discard,
                    }),
                    stencil_ops: None,
                }),
            });
            p.set_bind_group(0, &self.bind, &[]);
            p.set_pipeline(&self.terrain);
            p.set_index_buffer(self.idx.slice(..), wgpu::IndexFormat::Uint32);
            p.draw_indexed(0..self.idx_count, 0, 0..1);
            if self.gcount > 0 {
                p.set_pipeline(&self.grass);
                p.set_vertex_buffer(0, self.gverts.slice(..));
                p.set_vertex_buffer(1, self.gmats.slice(..));
                p.set_vertex_buffer(2, self.gcols.slice(..));
                p.set_index_buffer(self.gidx.slice(..), wgpu::IndexFormat::Uint16);
                p.draw_indexed(0..18, 0, 0..self.gcount);
            }
            p.set_pipeline(&self.water);
            p.draw(0..6, 0..1);
        }
        let read = self
            .ts
            .as_ref()
            .filter(|_| self.frames.is_multiple_of(30) && !self.pending.load(Ordering::Relaxed));
        if let Some((q, res, rd)) = read {
            enc.resolve_query_set(q, 0..2, res, 0);
            enc.copy_buffer_to_buffer(res, 0, rd, 0, 16);
        }
        self.queue.submit([enc.finish()]);
        frame.present();
        self.frames += 1;
        if read.is_some() {
            let rd = self.ts.as_ref().unwrap().2.clone();
            let (ms, pending) = (self.gpu_ms.clone(), self.pending.clone());
            let period = self.queue.get_timestamp_period() as f64;
            pending.store(true, Ordering::Relaxed);
            let rd2 = rd.clone();
            rd.slice(..).map_async(wgpu::MapMode::Read, move |r| {
                if r.is_ok() {
                    let d = rd2.slice(..).get_mapped_range();
                    let t: &[u64] = bytemuck::cast_slice(&d);
                    *ms.lock().unwrap() = t[1].saturating_sub(t[0]) as f64 * period / 1e6;
                    drop(d);
                    rd2.unmap();
                }
                pending.store(false, Ordering::Relaxed);
            });
        }
        Ok(())
    }
}
