//! Full-scene renderer (Phase 2 of the all-in Rust plan). One mesh arena (one vertex + one index buffer), one instance
//! buffer and a light list are filled by the host once per frame (`set_frame`), then `render` runs the whole frame:
//! shadow map → sky-view LUT → HDR 4x MSAA main pass (sky, meshes, water; reversed infinite Z) → bloom chain → grade.
//! WGSL in `frame.wgsl` and `post.wgsl`. No per-object calls cross the JS/WASM boundary.
use bytemuck::{Pod, Zeroable};
use glam::{Mat4, Vec3};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

const HDR: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const DEPTH: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;
const MSAA: u32 = 4;
const SHADOW: u32 = 2048;
/// Cascaded sun shadows: CASCADES nested, camera-centred, texel-snapped orthographic maps of radius range * CASCADE_SCALE[i], one layer each.
const CASCADES: usize = 3;
const CASCADE_SCALE: [f32; CASCADES] = [0.3, 1.0, 3.5];
const MIPS: u32 = 5;
const LUT: (u32, u32) = (256, 128);
const MAX_LIGHTS: usize = 1024;
/// Clustered lights: the view frustum is cut into CLUSTER_X x CLUSTER_Y screen tiles and CLUSTER_Z exponential depth slices between `CLUSTER_NEAR` and `CLUSTER_FAR`;
/// each cluster lists the lights that can touch it (built on the CPU every frame, see `cluster_lights`), so a pixel loops over a handful instead of every light.
pub const CLUSTER_X: usize = 16;
pub const CLUSTER_Y: usize = 9;
pub const CLUSTER_Z: usize = 24;
pub const CLUSTER_NEAR: f32 = 0.3;
pub const CLUSTER_FAR: f32 = 300.0;
const CLUSTER_INDEX_CAP: usize = 1 << 17;
/// floats per vertex: position 3, normal 3, colour 4
pub const VF: usize = 10;
/// floats per instance: matrix 16, colour 4, material 4 (roughness, metalness, emissive, kind),
/// tex0 4 (world tile length in metres or 0 = mesh uv, aspect, packed-detail mode + bump / 16, unused),
/// tex1 4 (normal layer, ORM layer, emissive layer, unused; -1 = none)
pub const IF: usize = 32;
/// Albedo texture atlas: `ATLAS_LAYERS` layers of `ATLAS_SIZE` x `ATLAS_SIZE` RGBA8 (sRGB, full mip chain). A mesh instance picks a layer with `kind = 4 + layer` (instance float 23; kind 0 plain, 1 terrain, 2 streamed-world facade).
pub const ATLAS_SIZE: u32 = 512;
pub const ATLAS_LAYERS: u32 = 16;
/// Data atlas (linear RGBA8, full mip chain): tangent-space normal maps, ORM maps (R occlusion, G roughness, B metalness) and packed detail sets
/// (R albedo luminance, G roughness, B height). Emissive maps are colour and live in the albedo atlas.
pub const DATA_LAYERS: u32 = 12;
/// Mip levels of one atlas layer (512 down to 1).
pub const ATLAS_MIPS: u32 = 10;
/// Joint palette capacity in 4x4 matrices (all skinned instances of a frame share it; an instance's `tex1.w` is its first matrix, -1 = not skinned).
pub const PALETTE_MATS: usize = 8192;
/// floats per light: position 3 + range, colour 3 + type, direction 3 + cos(outer cone)
pub const LF: usize = 12;
/// floats in the `render` parameter block (layout documented on `render`)
pub const PF: usize = 64;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct Uni {
    view: [f32; 16],
    proj: [f32; 16],
    ivp: [f32; 16],
    lvp: [[f32; 16]; CASCADES],
    cam: [f32; 4],
    sun: [f32; 4],
    sun_col: [f32; 4],
    env: [f32; 4],
    misc: [f32; 4],
    screen: [f32; 4],
    sky_sun: [f32; 4],
    casc: [f32; 4],
    clus: [f32; 4], // cluster near, far, slices / ln(far / near), 0
}

#[derive(Clone, Copy)]
struct MeshRec {
    base_vertex: i32,
    first_index: u32,
    index_count: u32,
    vcount: u32,
    live: bool,
}

#[derive(Default, Clone, Copy)]
pub struct FrameStats {
    pub draw_calls: u32,
    pub triangles: u64,
    pub gpu_ms: f64,
    pub frames: u64,
    pub meshes: u32,
    pub vertices: u32,
    pub instances: u32,
    pub lights: u32,
}

struct Targets {
    msaa: wgpu::TextureView,
    depth: wgpu::TextureView,
    hdr: wgpu::TextureView,
    bloom_mips: Vec<wgpu::TextureView>,
    down: Vec<wgpu::BindGroup>,
    up: Vec<wgpu::BindGroup>,
    comp: wgpu::BindGroup,
}

pub struct Renderer {
    device: wgpu::Device,
    queue: wgpu::Queue,
    surface: wgpu::Surface<'static>,
    config: wgpu::SurfaceConfiguration,
    ubuf: wgpu::Buffer,
    lbuf: wgpu::Buffer,
    lights_cpu: Vec<f32>,
    cl_ranges: wgpu::Buffer,
    cl_index: wgpu::Buffer,
    main_bind: wgpu::BindGroup,
    bare_bind: wgpu::BindGroup,
    lut_view: wgpu::TextureView,
    shadow_layers: Vec<wgpu::TextureView>,
    shadow_ubufs: Vec<wgpu::Buffer>,
    shadow_binds: Vec<wgpu::BindGroup>,
    p_lut: wgpu::RenderPipeline,
    p_sky: wgpu::RenderPipeline,
    p_mesh: wgpu::RenderPipeline,
    p_water: wgpu::RenderPipeline,
    p_glass: wgpu::RenderPipeline,
    p_shadow: wgpu::RenderPipeline,
    p_down: wgpu::RenderPipeline,
    p_up: wgpu::RenderPipeline,
    p_comp: wgpu::RenderPipeline,
    post_a: wgpu::BindGroupLayout,
    post_b: wgpu::BindGroupLayout,
    lin: wgpu::Sampler,
    pu: Vec<wgpu::Buffer>,
    t: Targets,
    // arena
    verts: Vec<f32>,
    idx: Vec<u32>,
    meshes: Vec<MeshRec>,
    vbuf: wgpu::Buffer,
    uvs: Vec<f32>,
    uvbuf: wgpu::Buffer,
    uvdirty: bool,
    skins: Vec<f32>,
    skinbuf: wgpu::Buffer,
    skindirty: bool,
    palette: wgpu::Buffer,
    atlas: wgpu::Texture,
    data_atlas: wgpu::Texture,
    ibuf: wgpu::Buffer,
    vdirty: (usize, usize),
    idirty: (usize, usize),
    inst: wgpu::Buffer,
    inst_cap: usize,
    draws: Vec<[u32; 4]>,
    nlights: u32,
    ts: Option<(wgpu::QuerySet, wgpu::Buffer, wgpu::Buffer)>,
    gpu_ms: Arc<Mutex<f64>>,
    pending: Arc<AtomicBool>,
    stats: FrameStats,
    pub adapter_info: String,
}

fn buf(d: &wgpu::Device, label: &str, size: u64, usage: wgpu::BufferUsages) -> wgpu::Buffer {
    d.create_buffer(&wgpu::BufferDescriptor {
        label: Some(label),
        size: size.max(16),
        usage,
        mapped_at_creation: false,
    })
}
fn tex(
    d: &wgpu::Device,
    w: u32,
    h: u32,
    f: wgpu::TextureFormat,
    samples: u32,
    mips: u32,
    usage: wgpu::TextureUsages,
) -> wgpu::Texture {
    d.create_texture(&wgpu::TextureDescriptor {
        label: None,
        size: wgpu::Extent3d {
            width: w.max(1),
            height: h.max(1),
            depth_or_array_layers: 1,
        },
        mip_level_count: mips,
        sample_count: samples,
        dimension: wgpu::TextureDimension::D2,
        format: f,
        usage,
        view_formats: &[],
    })
}
fn entry(binding: u32, ty: wgpu::BindingType) -> wgpu::BindGroupLayoutEntry {
    wgpu::BindGroupLayoutEntry {
        binding,
        visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
        ty,
        count: None,
    }
}
fn tex_entry(binding: u32) -> wgpu::BindGroupLayoutEntry {
    entry(
        binding,
        wgpu::BindingType::Texture {
            sample_type: wgpu::TextureSampleType::Float { filterable: true },
            view_dimension: wgpu::TextureViewDimension::D2,
            multisampled: false,
        },
    )
}
fn uni_entry(binding: u32) -> wgpu::BindGroupLayoutEntry {
    entry(
        binding,
        wgpu::BindingType::Buffer {
            ty: wgpu::BufferBindingType::Uniform,
            has_dynamic_offset: false,
            min_binding_size: None,
        },
    )
}

impl Renderer {
    pub async fn new(
        target: wgpu::SurfaceTarget<'static>,
        width: u32,
        height: u32,
    ) -> Result<Renderer, String> {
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
            .ok_or("no WebGPU adapter")?;
        let want = wgpu::Features::TIMESTAMP_QUERY & adapter.features();
        let (device, queue) = adapter
            .request_device(
                &wgpu::DeviceDescriptor {
                    label: Some("n0-frame"),
                    required_features: want,
                    required_limits: adapter.limits(),
                    memory_hints: wgpu::MemoryHints::Performance,
                },
                None,
            )
            .await
            .map_err(|e| format!("device: {e}"))?;
        let caps = surface.get_capabilities(&adapter);
        let format = caps
            .formats
            .iter()
            .copied()
            .find(|f| !f.is_srgb())
            .unwrap_or(caps.formats[0]);
        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format,
            width: width.max(1),
            height: height.max(1),
            present_mode: wgpu::PresentMode::Fifo,
            desired_maximum_frame_latency: 2,
            alpha_mode: caps.alpha_modes[0],
            view_formats: vec![],
        };
        surface.configure(&device, &config);
        let d = &device;
        let frame_mod = d.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("frame"),
            source: wgpu::ShaderSource::Wgsl(include_str!("frame.wgsl").into()),
        });
        let post_mod = d.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("post"),
            source: wgpu::ShaderSource::Wgsl(include_str!("post.wgsl").into()),
        });
        use wgpu::BufferUsages as B;
        let ubuf = buf(
            d,
            "uniforms",
            std::mem::size_of::<Uni>() as u64,
            B::UNIFORM | B::COPY_DST,
        );
        let lbuf = buf(
            d,
            "lights",
            (MAX_LIGHTS * LF * 4) as u64,
            B::STORAGE | B::COPY_DST,
        );
        let lut = tex(
            d,
            LUT.0,
            LUT.1,
            HDR,
            1,
            1,
            wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING,
        );
        let lut_view = lut.create_view(&Default::default());
        let shadow = d.create_texture(&wgpu::TextureDescriptor {
            label: Some("shadow-cascades"),
            size: wgpu::Extent3d {
                width: SHADOW,
                height: SHADOW,
                depth_or_array_layers: CASCADES as u32,
            },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: DEPTH,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING,
            view_formats: &[],
        });
        let shadow_view = shadow.create_view(&wgpu::TextureViewDescriptor {
            dimension: Some(wgpu::TextureViewDimension::D2Array),
            ..Default::default()
        });
        let shadow_layers: Vec<wgpu::TextureView> = (0..CASCADES as u32)
            .map(|i| {
                shadow.create_view(&wgpu::TextureViewDescriptor {
                    dimension: Some(wgpu::TextureViewDimension::D2),
                    base_array_layer: i,
                    array_layer_count: Some(1),
                    ..Default::default()
                })
            })
            .collect();
        let dummy = tex(d, 1, 1, HDR, 1, 1, wgpu::TextureUsages::TEXTURE_BINDING)
            .create_view(&Default::default());
        let dummy_depth = tex(d, 1, 1, DEPTH, 1, 1, wgpu::TextureUsages::TEXTURE_BINDING)
            .create_view(&wgpu::TextureViewDescriptor {
                dimension: Some(wgpu::TextureViewDimension::D2Array),
                ..Default::default()
            });
        let lin = d.create_sampler(&wgpu::SamplerDescriptor {
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            address_mode_u: wgpu::AddressMode::Repeat,
            address_mode_v: wgpu::AddressMode::ClampToEdge,
            ..Default::default()
        });
        let clamp = d.create_sampler(&wgpu::SamplerDescriptor {
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            ..Default::default()
        });
        let cmp = d.create_sampler(&wgpu::SamplerDescriptor {
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            compare: Some(wgpu::CompareFunction::LessEqual),
            ..Default::default()
        });
        let main_layout = d.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("main"),
            entries: &[
                uni_entry(0),
                tex_entry(1),
                entry(
                    2,
                    wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                ),
                entry(
                    3,
                    wgpu::BindingType::Texture {
                        sample_type: wgpu::TextureSampleType::Depth,
                        view_dimension: wgpu::TextureViewDimension::D2Array,
                        multisampled: false,
                    },
                ),
                entry(
                    4,
                    wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Comparison),
                ),
                entry(
                    5,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Storage { read_only: true },
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                ),
                entry(
                    6,
                    wgpu::BindingType::Texture {
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                        view_dimension: wgpu::TextureViewDimension::D2Array,
                        multisampled: false,
                    },
                ),
                entry(
                    7,
                    wgpu::BindingType::Texture {
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                        view_dimension: wgpu::TextureViewDimension::D2Array,
                        multisampled: false,
                    },
                ),
                entry(
                    8,
                    wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                ),
                entry(
                    9,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Storage { read_only: true },
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                ),
                entry(
                    10,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Storage { read_only: true },
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                ),
                entry(
                    11,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Storage { read_only: true },
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                ),
            ],
        });
        let atlas = d.create_texture(&wgpu::TextureDescriptor {
            label: Some("atlas"),
            size: wgpu::Extent3d {
                width: ATLAS_SIZE,
                height: ATLAS_SIZE,
                depth_or_array_layers: ATLAS_LAYERS,
            },
            mip_level_count: ATLAS_MIPS,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8UnormSrgb,
            usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });
        let atlas_view = atlas.create_view(&wgpu::TextureViewDescriptor {
            dimension: Some(wgpu::TextureViewDimension::D2Array),
            ..Default::default()
        });
        let data_atlas = d.create_texture(&wgpu::TextureDescriptor {
            label: Some("data-atlas"),
            size: wgpu::Extent3d {
                width: ATLAS_SIZE,
                height: ATLAS_SIZE,
                depth_or_array_layers: DATA_LAYERS,
            },
            mip_level_count: ATLAS_MIPS,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });
        let data_view = data_atlas.create_view(&wgpu::TextureViewDescriptor {
            dimension: Some(wgpu::TextureViewDimension::D2Array),
            ..Default::default()
        });
        // material textures repeat on both axes, filter trilinearly and take 4x anisotropy (street surfaces seen at a grazing angle)
        let tex_smp = d.create_sampler(&wgpu::SamplerDescriptor {
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            mipmap_filter: wgpu::FilterMode::Linear,
            address_mode_u: wgpu::AddressMode::Repeat,
            address_mode_v: wgpu::AddressMode::Repeat,
            anisotropy_clamp: 4,
            ..Default::default()
        });
        // skinning: per-vertex joint indices + weights (8 floats), and the frame's joint palette
        let skinbuf = buf(d, "arena-skin", 1 << 20, B::VERTEX | B::COPY_DST);
        let palette = buf(
            d,
            "palette",
            (PALETTE_MATS * 64) as u64,
            B::STORAGE | B::COPY_DST,
        );
        let cl_ranges = buf(
            d,
            "cluster-ranges",
            (CLUSTER_X * CLUSTER_Y * CLUSTER_Z * 8) as u64,
            B::STORAGE | B::COPY_DST,
        );
        let cl_index = buf(
            d,
            "cluster-index",
            (CLUSTER_INDEX_CAP * 4) as u64,
            B::STORAGE | B::COPY_DST,
        );
        let mk_main = |ub: &wgpu::Buffer, lutv: &wgpu::TextureView, shv: &wgpu::TextureView| {
            d.create_bind_group(&wgpu::BindGroupDescriptor {
                label: None,
                layout: &main_layout,
                entries: &[
                    wgpu::BindGroupEntry {
                        binding: 0,
                        resource: ub.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 1,
                        resource: wgpu::BindingResource::TextureView(lutv),
                    },
                    wgpu::BindGroupEntry {
                        binding: 2,
                        resource: wgpu::BindingResource::Sampler(&lin),
                    },
                    wgpu::BindGroupEntry {
                        binding: 3,
                        resource: wgpu::BindingResource::TextureView(shv),
                    },
                    wgpu::BindGroupEntry {
                        binding: 4,
                        resource: wgpu::BindingResource::Sampler(&cmp),
                    },
                    wgpu::BindGroupEntry {
                        binding: 5,
                        resource: lbuf.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 6,
                        resource: wgpu::BindingResource::TextureView(&atlas_view),
                    },
                    wgpu::BindGroupEntry {
                        binding: 7,
                        resource: wgpu::BindingResource::TextureView(&data_view),
                    },
                    wgpu::BindGroupEntry {
                        binding: 8,
                        resource: wgpu::BindingResource::Sampler(&tex_smp),
                    },
                    wgpu::BindGroupEntry {
                        binding: 9,
                        resource: palette.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 10,
                        resource: cl_ranges.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 11,
                        resource: cl_index.as_entire_binding(),
                    },
                ],
            })
        };
        let main_bind = mk_main(&ubuf, &lut_view, &shadow_view);
        let bare_bind = mk_main(&ubuf, &dummy, &dummy_depth);
        let shadow_ubufs: Vec<wgpu::Buffer> = (0..CASCADES)
            .map(|_| {
                buf(
                    d,
                    "shadow-uniforms",
                    std::mem::size_of::<Uni>() as u64,
                    B::UNIFORM | B::COPY_DST,
                )
            })
            .collect();
        let shadow_binds: Vec<wgpu::BindGroup> = shadow_ubufs
            .iter()
            .map(|b| mk_main(b, &dummy, &dummy_depth))
            .collect();
        let main_pl = d.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: None,
            bind_group_layouts: &[&main_layout],
            push_constant_ranges: &[],
        });
        let vattrs = wgpu::vertex_attr_array![0 => Float32x3, 1 => Float32x3, 2 => Float32x4];
        let iattrs = wgpu::vertex_attr_array![3 => Float32x4, 4 => Float32x4, 5 => Float32x4, 6 => Float32x4, 7 => Float32x4, 8 => Float32x4, 10 => Float32x4, 11 => Float32x4];
        let uattrs = wgpu::vertex_attr_array![9 => Float32x2];
        let kattrs = wgpu::vertex_attr_array![12 => Float32x4, 13 => Float32x4];
        let vlayouts = [
            wgpu::VertexBufferLayout {
                array_stride: (VF * 4) as u64,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &vattrs,
            },
            wgpu::VertexBufferLayout {
                array_stride: (IF * 4) as u64,
                step_mode: wgpu::VertexStepMode::Instance,
                attributes: &iattrs,
            },
            wgpu::VertexBufferLayout {
                array_stride: 8,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &uattrs,
            },
            wgpu::VertexBufferLayout {
                array_stride: 32,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &kattrs,
            },
        ];
        let sattrs_v = wgpu::vertex_attr_array![0 => Float32x3];
        let sattrs_i = wgpu::vertex_attr_array![3 => Float32x4, 4 => Float32x4, 5 => Float32x4, 6 => Float32x4, 11 => Float32x4];
        let slayouts = [
            wgpu::VertexBufferLayout {
                array_stride: (VF * 4) as u64,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &sattrs_v,
            },
            wgpu::VertexBufferLayout {
                array_stride: (IF * 4) as u64,
                step_mode: wgpu::VertexStepMode::Instance,
                attributes: &sattrs_i,
            },
            wgpu::VertexBufferLayout {
                array_stride: 32,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes: &kattrs,
            },
        ];
        let ms = wgpu::MultisampleState {
            count: MSAA,
            ..Default::default()
        };
        let depth_state = |cmp: wgpu::CompareFunction, write: bool| {
            Some(wgpu::DepthStencilState {
                format: DEPTH,
                depth_write_enabled: write,
                depth_compare: cmp,
                stencil: Default::default(),
                bias: Default::default(),
            })
        };
        let pipe = |label: &str,
                    layout: &wgpu::PipelineLayout,
                    module: &wgpu::ShaderModule,
                    vs: &str,
                    fs: &str,
                    buffers: &[wgpu::VertexBufferLayout],
                    fmt: wgpu::TextureFormat,
                    depth: Option<wgpu::DepthStencilState>,
                    msaa: wgpu::MultisampleState,
                    blend: Option<wgpu::BlendState>| {
            d.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some(label),
                layout: Some(layout),
                vertex: wgpu::VertexState {
                    module,
                    entry_point: Some(vs),
                    buffers,
                    compilation_options: Default::default(),
                },
                fragment: Some(wgpu::FragmentState {
                    module,
                    entry_point: Some(fs),
                    targets: &[Some(wgpu::ColorTargetState {
                        format: fmt,
                        blend,
                        write_mask: wgpu::ColorWrites::ALL,
                    })],
                    compilation_options: Default::default(),
                }),
                primitive: Default::default(),
                depth_stencil: depth,
                multisample: msaa,
                multiview: None,
                cache: None,
            })
        };
        let none = wgpu::MultisampleState::default();
        let p_lut = pipe(
            "sky-lut",
            &main_pl,
            &frame_mod,
            "vs_full",
            "fs_sky_lut",
            &[],
            HDR,
            None,
            none,
            None,
        );
        let p_sky = pipe(
            "sky",
            &main_pl,
            &frame_mod,
            "vs_full",
            "fs_sky",
            &[],
            HDR,
            depth_state(wgpu::CompareFunction::Equal, false),
            ms,
            None,
        );
        let p_mesh = pipe(
            "mesh",
            &main_pl,
            &frame_mod,
            "vs_mesh",
            "fs_mesh",
            &vlayouts,
            HDR,
            depth_state(wgpu::CompareFunction::Greater, true),
            ms,
            None,
        );
        // blended surfaces (glass, shopfronts): depth-tested against the opaque scene, no depth write, drawn after the sky, groups sorted far to near by the host
        let p_glass = pipe(
            "glass",
            &main_pl,
            &frame_mod,
            "vs_mesh",
            "fs_glass",
            &vlayouts,
            HDR,
            depth_state(wgpu::CompareFunction::Greater, false),
            ms,
            Some(wgpu::BlendState::ALPHA_BLENDING),
        );
        let p_water = pipe(
            "water",
            &main_pl,
            &frame_mod,
            "vs_water",
            "fs_water",
            &[],
            HDR,
            depth_state(wgpu::CompareFunction::Greater, true),
            ms,
            None,
        );
        let p_shadow = d.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some("shadow"),
            layout: Some(&main_pl),
            vertex: wgpu::VertexState {
                module: &frame_mod,
                entry_point: Some("vs_shadow"),
                buffers: &slayouts,
                compilation_options: Default::default(),
            },
            fragment: None,
            primitive: Default::default(),
            depth_stencil: Some(wgpu::DepthStencilState {
                format: DEPTH,
                depth_write_enabled: true,
                depth_compare: wgpu::CompareFunction::LessEqual,
                stencil: Default::default(),
                bias: wgpu::DepthBiasState {
                    constant: 2,
                    slope_scale: 2.5,
                    clamp: 0.0,
                },
            }),
            multisample: none,
            multiview: None,
            cache: None,
        });
        let samp = entry(
            1,
            wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
        );
        let post_a = d.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("post-a"),
            entries: &[tex_entry(0), samp, uni_entry(2)],
        });
        let post_b = d.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("post-b"),
            entries: &[tex_entry(0), samp, tex_entry(3), uni_entry(4)],
        });
        let pl_a = d.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: None,
            bind_group_layouts: &[&post_a],
            push_constant_ranges: &[],
        });
        let pl_b = d.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: None,
            bind_group_layouts: &[&post_b],
            push_constant_ranges: &[],
        });
        let add = Some(wgpu::BlendState {
            color: wgpu::BlendComponent {
                src_factor: wgpu::BlendFactor::One,
                dst_factor: wgpu::BlendFactor::One,
                operation: wgpu::BlendOperation::Add,
            },
            alpha: wgpu::BlendComponent::REPLACE,
        });
        let p_down = pipe(
            "bloom-down",
            &pl_a,
            &post_mod,
            "vs_full",
            "fs_down",
            &[],
            HDR,
            None,
            none,
            None,
        );
        let p_up = pipe(
            "bloom-up",
            &pl_a,
            &post_mod,
            "vs_full",
            "fs_up",
            &[],
            HDR,
            None,
            none,
            add,
        );
        let p_comp = pipe(
            "composite",
            &pl_b,
            &post_mod,
            "vs_full",
            "fs_composite",
            &[],
            format,
            None,
            none,
            None,
        );
        let pu = (0..(MIPS * 2))
            .map(|_| buf(d, "post-u", 16, B::UNIFORM | B::COPY_DST))
            .collect::<Vec<_>>();
        let t = Self::targets(d, &queue, &config, &post_a, &post_b, &clamp, &pu, &ubuf);
        let ts = want.contains(wgpu::Features::TIMESTAMP_QUERY).then(|| {
            (
                d.create_query_set(&wgpu::QuerySetDescriptor {
                    label: None,
                    ty: wgpu::QueryType::Timestamp,
                    count: 2,
                }),
                buf(d, "ts", 16, B::QUERY_RESOLVE | B::COPY_SRC),
                buf(d, "ts-read", 16, B::MAP_READ | B::COPY_DST),
            )
        });
        let info = adapter.get_info();
        let vbuf = buf(d, "arena-v", 1 << 20, B::VERTEX | B::COPY_DST);
        let uvbuf = buf(d, "arena-uv", 1 << 19, B::VERTEX | B::COPY_DST);
        let ibuf = buf(d, "arena-i", 1 << 20, B::INDEX | B::COPY_DST);
        let inst = buf(
            d,
            "instances",
            (4096 * IF * 4) as u64,
            B::VERTEX | B::COPY_DST,
        );
        Ok(Renderer {
            p_lut,
            p_sky,
            p_mesh,
            p_water,
            p_glass,
            p_shadow,
            p_down,
            p_up,
            p_comp,
            post_a,
            post_b,
            lin: clamp,
            pu,
            t,
            ubuf,
            lbuf,
            lights_cpu: Vec::new(),
            cl_ranges,
            cl_index,
            main_bind,
            bare_bind,
            lut_view,
            shadow_layers,
            shadow_ubufs,
            shadow_binds,
            verts: Vec::new(),
            idx: Vec::new(),
            meshes: Vec::new(),
            vbuf,
            uvs: Vec::new(),
            uvbuf,
            uvdirty: false,
            skins: Vec::new(),
            skinbuf,
            skindirty: false,
            palette,
            atlas,
            data_atlas,
            ibuf,
            vdirty: (usize::MAX, 0),
            idirty: (usize::MAX, 0),
            inst,
            inst_cap: 4096,
            draws: Vec::new(),
            nlights: 0,
            ts,
            gpu_ms: Arc::new(Mutex::new(-1.0)),
            pending: Arc::new(AtomicBool::new(false)),
            stats: FrameStats::default(),
            adapter_info: format!("{:?} {}", info.backend, info.name),
            device,
            queue,
            surface,
            config,
        })
    }

    #[allow(clippy::too_many_arguments)]
    fn targets(
        d: &wgpu::Device,
        q: &wgpu::Queue,
        c: &wgpu::SurfaceConfiguration,
        post_a: &wgpu::BindGroupLayout,
        post_b: &wgpu::BindGroupLayout,
        smp: &wgpu::Sampler,
        pu: &[wgpu::Buffer],
        ubuf: &wgpu::Buffer,
    ) -> Targets {
        use wgpu::TextureUsages as T;
        let (w, h) = (c.width.max(1), c.height.max(1));
        let msaa =
            tex(d, w, h, HDR, MSAA, 1, T::RENDER_ATTACHMENT).create_view(&Default::default());
        let depth =
            tex(d, w, h, DEPTH, MSAA, 1, T::RENDER_ATTACHMENT).create_view(&Default::default());
        let hdr = tex(
            d,
            w,
            h,
            HDR,
            1,
            1,
            T::RENDER_ATTACHMENT | T::TEXTURE_BINDING,
        )
        .create_view(&Default::default());
        let (bw, bh) = ((w / 2).max(1), (h / 2).max(1));
        let bt = tex(
            d,
            bw,
            bh,
            HDR,
            1,
            MIPS,
            T::RENDER_ATTACHMENT | T::TEXTURE_BINDING,
        );
        let sizes: Vec<(u32, u32)> = (0..MIPS)
            .map(|i| ((bw >> i).max(1), (bh >> i).max(1)))
            .collect();
        let bloom_mips: Vec<wgpu::TextureView> = (0..MIPS)
            .map(|i| {
                bt.create_view(&wgpu::TextureViewDescriptor {
                    base_mip_level: i,
                    mip_level_count: Some(1),
                    ..Default::default()
                })
            })
            .collect();
        let bg = |src: &wgpu::TextureView, u: &wgpu::Buffer| {
            d.create_bind_group(&wgpu::BindGroupDescriptor {
                label: None,
                layout: post_a,
                entries: &[
                    wgpu::BindGroupEntry {
                        binding: 0,
                        resource: wgpu::BindingResource::TextureView(src),
                    },
                    wgpu::BindGroupEntry {
                        binding: 1,
                        resource: wgpu::BindingResource::Sampler(smp),
                    },
                    wgpu::BindGroupEntry {
                        binding: 2,
                        resource: u.as_entire_binding(),
                    },
                ],
            })
        };
        // down i: source (hdr for i = 0, else mip i-1) -> mip i; up i: mip i+1 -> mip i (additive)
        let mut down = Vec::new();
        for i in 0..MIPS as usize {
            let (sw, sh) = if i == 0 { (w, h) } else { sizes[i - 1] };
            q.write_buffer(
                &pu[i],
                0,
                bytemuck::cast_slice(&[
                    1.0 / sw as f32,
                    1.0 / sh as f32,
                    if i == 0 { 1.0 } else { 0.0 },
                    0.0,
                ]),
            );
            down.push(bg(if i == 0 { &hdr } else { &bloom_mips[i - 1] }, &pu[i]));
        }
        let mut up = Vec::new();
        for i in 0..(MIPS as usize - 1) {
            let (sw, sh) = sizes[i + 1];
            let k = MIPS as usize + i;
            q.write_buffer(
                &pu[k],
                0,
                bytemuck::cast_slice(&[1.0 / sw as f32, 1.0 / sh as f32, 0.0, 0.0]),
            );
            up.push(bg(&bloom_mips[i + 1], &pu[k]));
        }
        let bloom_all = bt.create_view(&Default::default());
        let comp = d.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None,
            layout: post_b,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: wgpu::BindingResource::TextureView(&hdr),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: wgpu::BindingResource::Sampler(smp),
                },
                wgpu::BindGroupEntry {
                    binding: 3,
                    resource: wgpu::BindingResource::TextureView(&bloom_all),
                },
                wgpu::BindGroupEntry {
                    binding: 4,
                    resource: ubuf.as_entire_binding(),
                },
            ],
        });
        Targets {
            msaa,
            depth,
            hdr,
            bloom_mips,
            down,
            up,
            comp,
        }
    }

    pub fn resize(&mut self, w: u32, h: u32) {
        let (w, h) = (w.max(1), h.max(1));
        if w == self.config.width && h == self.config.height {
            return;
        }
        self.config.width = w;
        self.config.height = h;
        self.surface.configure(&self.device, &self.config);
        self.t = Self::targets(
            &self.device,
            &self.queue,
            &self.config,
            &self.post_a,
            &self.post_b,
            &self.lin,
            &self.pu,
            &self.ubuf,
        );
    }

    /// Add a mesh to the arena: `verts` is VF floats per vertex, `idx` indexes into it. Returns the mesh id.
    pub fn mesh_add(&mut self, verts: &[f32], idx: &[u32]) -> Result<u32, String> {
        if !verts.len().is_multiple_of(VF) || verts.is_empty() {
            return Err(format!("vertices need {VF} floats each"));
        }
        let vcount = (verts.len() / VF) as u32;
        if let Some(bad) = idx.iter().find(|&&i| i >= vcount) {
            return Err(format!("index {bad} out of range ({vcount} vertices)"));
        }
        let rec = MeshRec {
            base_vertex: (self.verts.len() / VF) as i32,
            first_index: self.idx.len() as u32,
            index_count: idx.len() as u32,
            vcount,
            live: true,
        };
        let (v0, i0) = (self.verts.len(), self.idx.len());
        self.verts.extend_from_slice(verts);
        self.uvs.resize(self.verts.len() / VF * 2, 0.0);
        self.uvdirty = true;
        self.skins.resize(self.verts.len() / VF * 8, 0.0);
        self.skindirty = true;
        self.idx.extend_from_slice(idx);
        self.mark(v0, self.verts.len(), i0, self.idx.len());
        self.meshes.push(rec);
        Ok(self.meshes.len() as u32 - 1)
    }
    /// Overwrite a mesh's vertices in place (same vertex count), e.g. after a terrain brush.
    pub fn mesh_update(&mut self, id: u32, verts: &[f32]) -> Result<(), String> {
        let m = *self.meshes.get(id as usize).ok_or("unknown mesh")?;
        if verts.len() != m.vcount as usize * VF {
            return Err("vertex count changed: add a new mesh instead".into());
        }
        let v0 = m.base_vertex as usize * VF;
        self.verts[v0..v0 + verts.len()].copy_from_slice(verts);
        self.mark(v0, v0 + verts.len(), usize::MAX, 0);
        Ok(())
    }
    /// Texture coordinates for a mesh (2 floats per vertex, same vertex count). Meshes without them sample (0, 0).
    pub fn mesh_set_uv(&mut self, id: u32, uv: &[f32]) -> Result<(), String> {
        let m = *self.meshes.get(id as usize).ok_or("unknown mesh")?;
        if uv.len() != m.vcount as usize * 2 {
            return Err("uv needs 2 floats per vertex".into());
        }
        let u0 = m.base_vertex as usize * 2;
        self.uvs[u0..u0 + uv.len()].copy_from_slice(uv);
        self.uvdirty = true;
        Ok(())
    }
    /// Skin data for a mesh: 8 floats per vertex (4 joint indices, 4 weights). Meshes without it (weights 0) are not skinned.
    pub fn mesh_set_skin(&mut self, id: u32, skin: &[f32]) -> Result<(), String> {
        let m = *self.meshes.get(id as usize).ok_or("unknown mesh")?;
        if skin.len() != m.vcount as usize * 8 {
            return Err("skin needs 8 floats per vertex".into());
        }
        let k0 = m.base_vertex as usize * 8;
        self.skins[k0..k0 + skin.len()].copy_from_slice(skin);
        self.skindirty = true;
        Ok(())
    }
    /// This frame's joint palette: 16 floats (column-major) per joint, at most PALETTE_MATS joints. Instances index it with `tex1.w`.
    pub fn set_palette(&mut self, mats: &[f32]) -> Result<(), String> {
        if mats.len() > PALETTE_MATS * 16 || !mats.len().is_multiple_of(16) {
            return Err(format!("palette holds at most {PALETTE_MATS} matrices"));
        }
        if !mats.is_empty() {
            self.queue
                .write_buffer(&self.palette, 0, bytemuck::cast_slice(mats));
        }
        Ok(())
    }
    /// Upload one albedo atlas layer: `rgba` is ATLAS_SIZE x ATLAS_SIZE x 4 bytes (sRGB). The mip chain is built here (averaged in linear light). Takes effect on the next frame.
    pub fn tex_set(&mut self, layer: u32, rgba: &[u8]) -> Result<(), String> {
        self.upload_layer(false, layer, rgba)
    }
    /// Upload one data atlas layer (normal map, ORM or packed detail): same size as an albedo layer, linear RGBA8, mips averaged per channel.
    pub fn tex_set_data(&mut self, layer: u32, rgba: &[u8]) -> Result<(), String> {
        self.upload_layer(true, layer, rgba)
    }
    fn upload_layer(&mut self, data: bool, layer: u32, rgba: &[u8]) -> Result<(), String> {
        let max = if data { DATA_LAYERS } else { ATLAS_LAYERS };
        if layer >= max {
            return Err(format!("layer {layer} out of range ({max})"));
        }
        if rgba.len() != (ATLAS_SIZE * ATLAS_SIZE * 4) as usize {
            return Err(format!("layer needs {ATLAS_SIZE}x{ATLAS_SIZE} RGBA bytes"));
        }
        let tex = if data { &self.data_atlas } else { &self.atlas };
        for (mip, (size, px)) in build_mips(rgba, ATLAS_SIZE, !data).iter().enumerate() {
            self.queue.write_texture(
                wgpu::TexelCopyTextureInfo {
                    texture: tex,
                    mip_level: mip as u32,
                    origin: wgpu::Origin3d {
                        x: 0,
                        y: 0,
                        z: layer,
                    },
                    aspect: wgpu::TextureAspect::All,
                },
                px,
                wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(size * 4),
                    rows_per_image: Some(*size),
                },
                wgpu::Extent3d {
                    width: *size,
                    height: *size,
                    depth_or_array_layers: 1,
                },
            );
        }
        Ok(())
    }
    /// Drop a mesh. Its arena space is not reused yet (compaction is Planned); draws that name it are skipped.
    pub fn mesh_free(&mut self, id: u32) {
        if let Some(m) = self.meshes.get_mut(id as usize) {
            m.live = false;
        }
    }
    fn mark(&mut self, v0: usize, v1: usize, i0: usize, i1: usize) {
        if v1 > v0 {
            self.vdirty = (self.vdirty.0.min(v0), self.vdirty.1.max(v1));
        }
        if i1 > i0 {
            self.idirty = (self.idirty.0.min(i0), self.idirty.1.max(i1));
        }
    }
    fn sync_arena(&mut self) {
        use wgpu::BufferUsages as B;
        let vbytes = (self.verts.len() * 4) as u64;
        if vbytes > self.vbuf.size() {
            self.vbuf = buf(
                &self.device,
                "arena-v",
                vbytes.next_power_of_two(),
                B::VERTEX | B::COPY_DST,
            );
            self.vdirty = (0, self.verts.len());
        }
        if self.uvdirty {
            let ub = (self.uvs.len() * 4) as u64;
            if ub > self.uvbuf.size() {
                self.uvbuf = buf(
                    &self.device,
                    "arena-uv",
                    ub.next_power_of_two(),
                    B::VERTEX | B::COPY_DST,
                );
            }
            self.queue
                .write_buffer(&self.uvbuf, 0, bytemuck::cast_slice(&self.uvs));
            self.uvdirty = false;
        }
        if self.skindirty {
            let kb = (self.skins.len() * 4) as u64;
            if kb > self.skinbuf.size() {
                self.skinbuf = buf(
                    &self.device,
                    "arena-skin",
                    kb.next_power_of_two(),
                    B::VERTEX | B::COPY_DST,
                );
            }
            self.queue
                .write_buffer(&self.skinbuf, 0, bytemuck::cast_slice(&self.skins));
            self.skindirty = false;
        }
        let ibytes = (self.idx.len() * 4) as u64;
        if ibytes > self.ibuf.size() {
            self.ibuf = buf(
                &self.device,
                "arena-i",
                ibytes.next_power_of_two(),
                B::INDEX | B::COPY_DST,
            );
            self.idirty = (0, self.idx.len());
        }
        if self.vdirty.1 > self.vdirty.0 {
            let (a, b) = self.vdirty;
            self.queue.write_buffer(
                &self.vbuf,
                (a * 4) as u64,
                bytemuck::cast_slice(&self.verts[a..b]),
            );
        }
        if self.idirty.1 > self.idirty.0 {
            let (a, b) = self.idirty;
            self.queue.write_buffer(
                &self.ibuf,
                (a * 4) as u64,
                bytemuck::cast_slice(&self.idx[a..b]),
            );
        }
        self.vdirty = (usize::MAX, 0);
        self.idirty = (usize::MAX, 0);
    }

    /// Per-frame scene: `inst` IF floats per instance, `draws` 4 u32 each (mesh, first instance, count, flags: 1 = casts shadow, 2 = blended),
    /// `lights` LF floats each (at most 256). One call per frame.
    pub fn set_frame(&mut self, inst: &[f32], draws: &[u32], lights: &[f32]) -> Result<(), String> {
        if !inst.len().is_multiple_of(IF)
            || !draws.len().is_multiple_of(4)
            || !lights.len().is_multiple_of(LF)
        {
            return Err("set_frame: bad buffer lengths".into());
        }
        let n = inst.len() / IF;
        if n > self.inst_cap {
            self.inst_cap = n.next_power_of_two();
            self.inst = buf(
                &self.device,
                "instances",
                (self.inst_cap * IF * 4) as u64,
                wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST,
            );
        }
        if !inst.is_empty() {
            self.queue
                .write_buffer(&self.inst, 0, bytemuck::cast_slice(inst));
        }
        self.draws.clear();
        for d in draws.as_chunks::<4>().0 {
            let ok = (d[0] as usize) < self.meshes.len() && (d[1] + d[2]) as usize <= n;
            if ok && d[2] > 0 {
                self.draws.push([d[0], d[1], d[2], d[3]]);
            }
        }
        let nl = (lights.len() / LF).min(MAX_LIGHTS);
        if nl > 0 {
            self.queue
                .write_buffer(&self.lbuf, 0, bytemuck::cast_slice(&lights[..nl * LF]));
        }
        self.nlights = nl as u32;
        self.lights_cpu.clear();
        self.lights_cpu.extend_from_slice(&lights[..nl * LF]);
        self.stats.instances = n as u32;
        Ok(())
    }

    /// Draw one frame. `p` (PF floats): 0..16 view, 16..32 projection, 32..48 inverse(projection*view) (column-major, three.js
    /// convention), 48..51 camera position, 51 time, 52..55 sun direction (toward the sun, may be below the horizon), 55 near plane,
    /// 56 wetness, 57 water level (< -1e8 = no water), 58 fog density, 59 exposure, 60 orthographic camera (1/0), 61 rain, 62 shadow
    /// range in metres.
    pub fn render(&mut self, p: &[f32]) -> Result<(), String> {
        if p.len() < PF {
            return Err(format!("render needs {PF} floats"));
        }
        self.sync_arena();
        let cam = Vec3::new(p[48], p[49], p[50]);
        let s = Vec3::new(p[52], p[53], p[54]).normalize_or(Vec3::Y);
        // sun colour from the optical depth along the sun ray (Kasten-Young air mass); below the horizon the moon takes over
        let el = s.y.clamp(-1.0, 1.0).asin().to_degrees();
        let air = 1.0 / (s.y.max(0.0) + 0.50572 * (el.max(-5.0) + 6.07995).powf(-1.6364));
        let tau = Vec3::new(5.8e-6, 13.5e-6, 33.1e-6) * 8000.0 * air
            + Vec3::splat(21e-6 * 1.1 * 1200.0 * air);
        let sun_col = Vec3::new((-tau.x).exp(), (-tau.y).exp(), (-tau.z).exp());
        let day = smooth(-0.03, 0.06, s.y);
        let (ldir, lcol, lint) = if s.y > -0.03 {
            (s, sun_col, 3.2 * day)
        } else {
            let m = -s;
            (m, Vec3::new(0.55, 0.65, 0.95), 0.08 * smooth(0.0, 0.2, m.y))
        };
        let night = 1.0 - smooth(-0.12, 0.15, s.y);
        let exposure = p[59] * (1.0 + night * 0.5); // auto exposure in post.wgsl does the rest
                                                    // shadow: ortho around the camera, texel-snapped so it does not shimmer as the camera moves
        let range = if p[62] > 1.0 { p[62] } else { 90.0 };
        let up = if ldir.y.abs() > 0.99 {
            Vec3::Z
        } else {
            Vec3::Y
        };
        let lv = Mat4::look_at_rh(ldir * 1000.0, Vec3::ZERO, up);
        let c = lv.transform_point3(cam);
        let mut lvps = [[0.0f32; 16]; CASCADES];
        let mut casc = [0.0f32; 4];
        for (i, k) in CASCADE_SCALE.iter().enumerate() {
            let rg = range * k;
            casc[i] = rg;
            let texel = 2.0 * rg / SHADOW as f32;
            let (cx, cy) = ((c.x / texel).round() * texel, (c.y / texel).round() * texel);
            let lp = Mat4::orthographic_rh(
                cx - rg,
                cx + rg,
                cy - rg,
                cy + rg,
                -c.z - 800.0,
                -c.z + 800.0,
            );
            lvps[i] = (lp * lv).to_cols_array();
        }
        {
            let (ranges, index) =
                cluster_lights(&p[0..16], p[16], p[21], &self.lights_cpu, p[60] > 0.5);
            self.queue
                .write_buffer(&self.cl_ranges, 0, bytemuck::cast_slice(&ranges));
            if !index.is_empty() {
                self.queue
                    .write_buffer(&self.cl_index, 0, bytemuck::cast_slice(&index));
            }
        }
        let texel = 2.0 * range / SHADOW as f32;
        let mut u = Uni {
            view: [0.0; 16],
            proj: [0.0; 16],
            ivp: [0.0; 16],
            lvp: lvps,
            cam: [cam.x, cam.y, cam.z, p[51]],
            sun: [ldir.x, ldir.y, ldir.z, lint],
            sun_col: [lcol.x, lcol.y, lcol.z, p[55].max(1e-4)],
            env: [p[56], p[57], p[58], exposure],
            misc: [self.nlights as f32, p[60], texel, p[61]],
            screen: [
                self.config.width as f32,
                self.config.height as f32,
                1.0 / self.config.width as f32,
                1.0 / self.config.height as f32,
            ],
            sky_sun: [s.x, s.y, s.z, day],
            casc,
            clus: [
                CLUSTER_NEAR,
                CLUSTER_FAR,
                CLUSTER_Z as f32 / (CLUSTER_FAR / CLUSTER_NEAR).ln(),
                0.0,
            ],
        };
        u.view.copy_from_slice(&p[0..16]);
        u.proj.copy_from_slice(&p[16..32]);
        u.ivp.copy_from_slice(&p[32..48]);
        self.queue
            .write_buffer(&self.ubuf, 0, bytemuck::bytes_of(&u));
        let frame = match self.surface.get_current_texture() {
            Ok(f) => f,
            Err(e) => {
                self.surface.configure(&self.device, &self.config);
                return Err(format!("surface: {e}"));
            }
        };
        let out = frame.texture.create_view(&Default::default());
        let mut enc = self.device.create_command_encoder(&Default::default());
        let tw = |begin: bool| {
            self.ts
                .as_ref()
                .map(|(q, _, _)| wgpu::RenderPassTimestampWrites {
                    query_set: q,
                    beginning_of_pass_write_index: begin.then_some(0),
                    end_of_pass_write_index: (!begin).then_some(1),
                })
        };
        let draws = std::mem::take(&mut self.draws);
        let mut calls = 0u32;
        let mut tris = 0u64;
        // 1. shadow cascades (one depth layer each; each pass reads its own copy of the uniforms whose lvp[0] is that cascade)
        for ci in 0..CASCADES {
            let mut uc = u;
            uc.lvp[0] = u.lvp[ci];
            self.queue
                .write_buffer(&self.shadow_ubufs[ci], 0, bytemuck::bytes_of(&uc));
            {
                let mut r = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                    label: Some("shadow"),
                    color_attachments: &[],
                    depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                        view: &self.shadow_layers[ci],
                        depth_ops: Some(wgpu::Operations {
                            load: wgpu::LoadOp::Clear(1.0),
                            store: wgpu::StoreOp::Store,
                        }),
                        stencil_ops: None,
                    }),
                    timestamp_writes: if ci == 0 { tw(true) } else { None },
                    occlusion_query_set: None,
                });
                if lint > 0.0 {
                    r.set_pipeline(&self.p_shadow);
                    r.set_bind_group(0, &self.shadow_binds[ci], &[]);
                    r.set_vertex_buffer(0, self.vbuf.slice(..));
                    r.set_vertex_buffer(1, self.inst.slice(..));
                    r.set_vertex_buffer(2, self.skinbuf.slice(..));
                    r.set_index_buffer(self.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                    for d in draws.iter().filter(|d| d[3] & 1 != 0) {
                        let m = self.meshes[d[0] as usize];
                        if !m.live {
                            continue;
                        }
                        r.draw_indexed(
                            m.first_index..m.first_index + m.index_count,
                            m.base_vertex,
                            d[1]..d[1] + d[2],
                        );
                        calls += 1;
                    }
                }
            }
        }
        // 2. sky-view LUT (re-rendered every frame: the sun moves with time of day; 256x128 is cheap)
        {
            let mut r = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("sky-lut"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &self.lut_view,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(wgpu::Color::BLACK),
                        store: wgpu::StoreOp::Store,
                    },
                })],
                depth_stencil_attachment: None,
                timestamp_writes: None,
                occlusion_query_set: None,
            });
            r.set_pipeline(&self.p_lut);
            r.set_bind_group(0, &self.bare_bind, &[]);
            r.draw(0..3, 0..1);
            calls += 1;
        }
        // 3. main HDR pass
        {
            let mut r = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("main"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &self.t.msaa,
                    resolve_target: Some(&self.t.hdr),
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(wgpu::Color::BLACK),
                        store: wgpu::StoreOp::Discard,
                    },
                })],
                depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                    view: &self.t.depth,
                    depth_ops: Some(wgpu::Operations {
                        load: wgpu::LoadOp::Clear(0.0),
                        store: wgpu::StoreOp::Discard,
                    }),
                    stencil_ops: None,
                }),
                timestamp_writes: None,
                occlusion_query_set: None,
            });
            r.set_bind_group(0, &self.main_bind, &[]);
            r.set_pipeline(&self.p_mesh);
            r.set_vertex_buffer(0, self.vbuf.slice(..));
            r.set_vertex_buffer(1, self.inst.slice(..));
            r.set_vertex_buffer(2, self.uvbuf.slice(..));
            r.set_vertex_buffer(3, self.skinbuf.slice(..));
            r.set_index_buffer(self.ibuf.slice(..), wgpu::IndexFormat::Uint32);
            for d in draws.iter().filter(|d| d[3] & 2 == 0) {
                let m = self.meshes[d[0] as usize];
                if !m.live {
                    continue;
                }
                r.draw_indexed(
                    m.first_index..m.first_index + m.index_count,
                    m.base_vertex,
                    d[1]..d[1] + d[2],
                );
                calls += 1;
                tris += (m.index_count / 3) as u64 * d[2] as u64;
            }
            if p[57] > -1e8 {
                r.set_pipeline(&self.p_water);
                r.draw(0..6, 0..1);
                calls += 1;
            }
            r.set_pipeline(&self.p_sky);
            r.draw(0..3, 0..1);
            calls += 1;
            if draws.iter().any(|d| d[3] & 2 != 0) {
                r.set_pipeline(&self.p_glass);
                r.set_vertex_buffer(0, self.vbuf.slice(..));
                r.set_vertex_buffer(1, self.inst.slice(..));
                r.set_vertex_buffer(2, self.uvbuf.slice(..));
                r.set_vertex_buffer(3, self.skinbuf.slice(..));
                r.set_index_buffer(self.ibuf.slice(..), wgpu::IndexFormat::Uint32);
                for d in draws.iter().filter(|d| d[3] & 2 != 0) {
                    let m = self.meshes[d[0] as usize];
                    if !m.live {
                        continue;
                    }
                    r.draw_indexed(
                        m.first_index..m.first_index + m.index_count,
                        m.base_vertex,
                        d[1]..d[1] + d[2],
                    );
                    calls += 1;
                    tris += (m.index_count / 3) as u64 * d[2] as u64;
                }
            }
        }
        // 4. bloom: down the mip chain, then tent-upsample back up additively
        let pass = |enc: &mut wgpu::CommandEncoder,
                    view: &wgpu::TextureView,
                    pipe: &wgpu::RenderPipeline,
                    bg: &wgpu::BindGroup,
                    load: bool,
                    ts: Option<wgpu::RenderPassTimestampWrites>| {
            let mut r = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: None,
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: if load {
                            wgpu::LoadOp::Load
                        } else {
                            wgpu::LoadOp::Clear(wgpu::Color::BLACK)
                        },
                        store: wgpu::StoreOp::Store,
                    },
                })],
                depth_stencil_attachment: None,
                timestamp_writes: ts,
                occlusion_query_set: None,
            });
            r.set_pipeline(pipe);
            r.set_bind_group(0, bg, &[]);
            r.draw(0..3, 0..1);
        };
        for i in 0..MIPS as usize {
            pass(
                &mut enc,
                &self.t.bloom_mips[i],
                &self.p_down,
                &self.t.down[i],
                false,
                None,
            );
        }
        for i in (0..MIPS as usize - 1).rev() {
            pass(
                &mut enc,
                &self.t.bloom_mips[i],
                &self.p_up,
                &self.t.up[i],
                true,
                None,
            );
        }
        // 5. grade to the canvas
        pass(&mut enc, &out, &self.p_comp, &self.t.comp, false, tw(false));
        calls += MIPS * 2;
        let read = self.ts.as_ref().filter(|_| {
            self.stats.frames.is_multiple_of(30) && !self.pending.load(Ordering::Relaxed)
        });
        if let Some((q, res, rd)) = read {
            enc.resolve_query_set(q, 0..2, res, 0);
            enc.copy_buffer_to_buffer(res, 0, rd, 0, 16);
        }
        self.queue.submit([enc.finish()]);
        frame.present();
        self.draws = draws;
        self.stats.frames += 1;
        self.stats.draw_calls = calls;
        self.stats.triangles = tris;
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

    pub fn stats(&self) -> FrameStats {
        let mut s = self.stats;
        s.gpu_ms = *self.gpu_ms.lock().unwrap();
        s.meshes = self.meshes.iter().filter(|m| m.live).count() as u32;
        s.vertices = (self.verts.len() / VF) as u32;
        s.lights = self.nlights;
        s
    }
}

fn smooth(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Depth slice of a view-space distance (exponential between CLUSTER_NEAR and CLUSTER_FAR); the shader uses the same formula.
fn cluster_slice(d: f32) -> usize {
    let k = CLUSTER_Z as f32 / (CLUSTER_FAR / CLUSTER_NEAR).ln();
    ((d.max(CLUSTER_NEAR) / CLUSTER_NEAR).ln() * k)
        .floor()
        .clamp(0.0, (CLUSTER_Z - 1) as f32) as usize
}

/// Bin lights into view clusters. `view` is the column-major view matrix, `p00` / `p11` the projection's x and y scale, `lights` LF floats each
/// (position + range first). Returns per-cluster `[offset, count]` (index = x + CLUSTER_X * (y + CLUSTER_Y * slice), y from the top of the screen) and the
/// flat light index list. An orthographic camera gets the same first 64 lights in every cluster. Lights past CLUSTER_FAR land in the last slice.
pub fn cluster_lights(
    view: &[f32],
    p00: f32,
    p11: f32,
    lights: &[f32],
    ortho: bool,
) -> (Vec<[u32; 2]>, Vec<u32>) {
    let nc = CLUSTER_X * CLUSTER_Y * CLUSTER_Z;
    let nl = lights.len() / LF;
    if ortho || nl == 0 {
        let n = if ortho { nl.min(64) } else { 0 };
        return (vec![[0, n as u32]; nc], (0..n as u32).collect());
    }
    // (x range, y range, slice range) per light, or None when it cannot touch the frustum
    let mut spans: Vec<Option<[usize; 6]>> = Vec::with_capacity(nl);
    let mut counts = vec![0u32; nc];
    for l in lights.as_chunks::<LF>().0 {
        let (px, py, pz, r) = (l[0], l[1], l[2], l[3]);
        let cx = view[0] * px + view[4] * py + view[8] * pz + view[12];
        let cy = view[1] * px + view[5] * py + view[9] * pz + view[13];
        let cz = view[2] * px + view[6] * py + view[10] * pz + view[14];
        let (zmin, zmax) = (-cz - r, -cz + r);
        if zmax < CLUSTER_NEAR || zmin > CLUSTER_FAR {
            spans.push(None);
            continue;
        }
        let (z0, z1) = (cluster_slice(zmin), cluster_slice(zmax));
        let (mut x0, mut x1, mut y0, mut y1) = (0usize, CLUSTER_X - 1, 0usize, CLUSTER_Y - 1);
        if zmin > CLUSTER_NEAR {
            // extreme of x / depth over the sphere's box: the near face for the side facing the axis, the far face otherwise
            let ext = |lo: f32, hi: f32| {
                let a = if lo < 0.0 { lo / zmin } else { lo / zmax };
                let b = if hi > 0.0 { hi / zmin } else { hi / zmax };
                (a, b)
            };
            let (ax, bx) = ext(cx - r, cx + r);
            let (ay, by) = ext(cy - r, cy + r);
            let to = |v: f32, n: usize| {
                ((v * 0.5 + 0.5) * n as f32)
                    .floor()
                    .clamp(0.0, (n - 1) as f32) as usize
            };
            x0 = to(ax * p00, CLUSTER_X);
            x1 = to(bx * p00, CLUSTER_X);
            y0 = CLUSTER_Y - 1 - to(by * p11, CLUSTER_Y);
            y1 = CLUSTER_Y - 1 - to(ay * p11, CLUSTER_Y);
        }
        for z in z0..=z1 {
            for y in y0..=y1 {
                for x in x0..=x1 {
                    counts[x + CLUSTER_X * (y + CLUSTER_Y * z)] += 1;
                }
            }
        }
        spans.push(Some([x0, x1, y0, y1, z0, z1]));
    }
    let mut ranges = vec![[0u32; 2]; nc];
    let mut total = 0u32;
    for (r, c) in ranges.iter_mut().zip(&counts) {
        let c = (*c).min(CLUSTER_INDEX_CAP.saturating_sub(total as usize) as u32);
        *r = [total, 0];
        total += c;
    }
    let mut index = vec![0u32; total as usize];
    for (li, sp) in spans.iter().enumerate() {
        let Some([x0, x1, y0, y1, z0, z1]) = sp else {
            continue;
        };
        for z in *z0..=*z1 {
            for y in *y0..=*y1 {
                for x in *x0..=*x1 {
                    let ci = x + CLUSTER_X * (y + CLUSTER_Y * z);
                    let cap = if ci + 1 < nc {
                        ranges[ci + 1][0]
                    } else {
                        total
                    };
                    let r = &mut ranges[ci];
                    if r[0] + r[1] < cap {
                        index[(r[0] + r[1]) as usize] = li as u32;
                        r[1] += 1;
                    }
                }
            }
        }
    }
    (ranges, index)
}

/// Full mip chain of a square RGBA8 image, level 0 first: `(side, bytes)` per level. 2x2 box filter; sRGB images are averaged in linear light
/// (alpha is always linear) so far-away brick does not go darker than the brick up close.
pub fn build_mips(base: &[u8], size: u32, srgb: bool) -> Vec<(u32, Vec<u8>)> {
    let to_lin: Vec<f32> = (0..256)
        .map(|i| {
            let c = i as f32 / 255.0;
            if srgb {
                if c <= 0.04045 {
                    c / 12.92
                } else {
                    ((c + 0.055) / 1.055).powf(2.4)
                }
            } else {
                c
            }
        })
        .collect();
    let enc = |l: f32| -> u8 {
        let c = l.clamp(0.0, 1.0);
        let v = if srgb {
            if c <= 0.0031308 {
                c * 12.92
            } else {
                1.055 * c.powf(1.0 / 2.4) - 0.055
            }
        } else {
            c
        };
        (v * 255.0 + 0.5) as u8
    };
    let mut out = vec![(size, base.to_vec())];
    let mut s = size;
    while s > 1 {
        let n = s / 2;
        let src = &out.last().unwrap().1;
        let mut dst = vec![0u8; (n * n * 4) as usize];
        for y in 0..n {
            for x in 0..n {
                for c in 0..4usize {
                    let at = |dx: u32, dy: u32| {
                        src[((((y * 2 + dy) * s) + x * 2 + dx) * 4) as usize + c]
                    };
                    let v = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
                    dst[((y * n + x) * 4) as usize + c] = if c == 3 {
                        ((v[0] as u32 + v[1] as u32 + v[2] as u32 + v[3] as u32 + 2) / 4) as u8
                    } else {
                        enc((to_lin[v[0] as usize]
                            + to_lin[v[1] as usize]
                            + to_lin[v[2] as usize]
                            + to_lin[v[3] as usize])
                            * 0.25)
                    };
                }
            }
        }
        out.push((n, dst));
        s = n;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    fn identity_view() -> [f32; 16] {
        let mut v = [0.0; 16];
        v[0] = 1.0;
        v[5] = 1.0;
        v[10] = 1.0;
        v[15] = 1.0;
        v
    }
    fn light(x: f32, y: f32, z: f32, r: f32) -> Vec<f32> {
        let mut l = vec![0.0; LF];
        l[..4].copy_from_slice(&[x, y, z, r]);
        l
    }
    #[test]
    fn a_light_lands_only_in_clusters_it_can_touch() {
        // camera at the origin looking down -z, 90 degree fov (p00 = p11 = 1); a small light 20 m ahead and 8 m to the right
        let (ranges, index) = cluster_lights(
            &identity_view(),
            1.0,
            1.0,
            &light(8.0, 0.0, -20.0, 3.0),
            false,
        );
        let hit: usize = ranges.iter().filter(|r| r[1] > 0).count();
        assert!(hit > 0 && hit < 60, "hit {hit}");
        assert!(index.iter().all(|&i| i == 0));
        // the cluster straight ahead on the left does not list it; the one on the right at its depth does
        let z = cluster_slice(20.0);
        let right = CLUSTER_X - 3 + CLUSTER_X * (CLUSTER_Y / 2 + CLUSTER_Y * z);
        let left = 1 + CLUSTER_X * (CLUSTER_Y / 2 + CLUSTER_Y * z);
        assert_eq!(ranges[right][1], 1);
        assert_eq!(ranges[left][1], 0);
    }
    #[test]
    fn lights_behind_the_camera_or_past_the_far_plane_are_dropped() {
        let mut l = light(0.0, 0.0, 30.0, 5.0);
        l.extend(light(0.0, 0.0, -2000.0, 5.0));
        let (ranges, index) = cluster_lights(&identity_view(), 1.0, 1.0, &l, false);
        assert!(index.is_empty() && ranges.iter().all(|r| r[1] == 0));
    }
    #[test]
    fn a_light_around_the_camera_is_in_every_screen_tile_of_the_near_slices() {
        let (ranges, _) = cluster_lights(
            &identity_view(),
            1.0,
            1.0,
            &light(0.0, 0.0, 0.0, 4.0),
            false,
        );
        assert_eq!(ranges[0][1], 1);
        assert_eq!(ranges[CLUSTER_X * CLUSTER_Y - 1][1], 1);
    }
    #[test]
    fn orthographic_cameras_share_one_list() {
        let mut l = light(0.0, 0.0, 0.0, 5.0);
        l.extend(light(1.0, 0.0, 0.0, 5.0));
        let (ranges, index) = cluster_lights(&identity_view(), 1.0, 1.0, &l, true);
        assert_eq!(index, vec![0, 1]);
        assert!(ranges.iter().all(|r| *r == [0, 2]));
    }
    #[test]
    fn mip_chain_has_every_level_down_to_one_texel() {
        let base = vec![128u8; (ATLAS_SIZE * ATLAS_SIZE * 4) as usize];
        let m = build_mips(&base, ATLAS_SIZE, true);
        assert_eq!(m.len() as u32, ATLAS_MIPS);
        assert_eq!(m.last().unwrap().0, 1);
        assert_eq!(m[3].1.len(), 64 * 64 * 4);
    }
    #[test]
    fn srgb_mips_average_in_linear_light() {
        // a black/white checker averages to linear 0.5, which is sRGB ~188, not 128
        let mut base = vec![0u8; 2 * 2 * 4];
        for (i, px) in base.chunks_mut(4).enumerate() {
            let v = if i == 0 || i == 3 { 255 } else { 0 };
            px.copy_from_slice(&[v, v, v, 255]);
        }
        let m = build_mips(&base, 2, true);
        let g = m[1].1[0];
        assert!((186..=190).contains(&g), "got {g}");
        let lin = build_mips(&base, 2, false);
        assert!((127..=129).contains(&lin[1].1[0]));
        assert_eq!(m[1].1[3], 255);
    }
}
