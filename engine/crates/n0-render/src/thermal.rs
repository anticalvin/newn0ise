//! GPU thermal erosion: all iterations are recorded into one command buffer (ping-pong storage buffers) and the height field is
//! read back once. No per-iteration submits, no per-frame pipeline creation: the pipeline is built once per `Gpu`.
use crate::{readback, Gpu};
use bytemuck::{Pod, Zeroable};
use n0_scene::erosion::K;
use n0_scene::terrain::{N, W};
use wgpu::util::DeviceExt;

#[repr(C)]
#[derive(Clone, Copy, Pod, Zeroable)]
struct Params {
    w: u32,
    n: u32,
    talus: f32,
    k: f32,
}

pub struct ThermalErosion {
    pipeline: wgpu::ComputePipeline,
    layout: wgpu::BindGroupLayout,
}
pub struct Timing {
    pub gpu_ms: Option<f64>,
}

impl ThermalErosion {
    pub fn new(gpu: &Gpu) -> Self {
        let d = &gpu.device;
        let module = d.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("thermal"),
            source: wgpu::ShaderSource::Wgsl(include_str!("thermal.wgsl").into()),
        });
        let entry = |binding, ty| wgpu::BindGroupLayoutEntry {
            binding,
            visibility: wgpu::ShaderStages::COMPUTE,
            ty,
            count: None,
        };
        let buf = |read_only| wgpu::BindingType::Buffer {
            ty: wgpu::BufferBindingType::Storage { read_only },
            has_dynamic_offset: false,
            min_binding_size: None,
        };
        let layout = d.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("thermal"),
            entries: &[
                entry(
                    0,
                    wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Uniform,
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                ),
                entry(1, buf(true)),
                entry(2, buf(false)),
            ],
        });
        let pl = d.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("thermal"),
            bind_group_layouts: &[&layout],
            push_constant_ranges: &[],
        });
        let pipeline = d.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
            label: Some("thermal"),
            layout: Some(&pl),
            module: &module,
            entry_point: Some("main"),
            compilation_options: Default::default(),
            cache: None,
        });
        Self { pipeline, layout }
    }

    /// Erode `h` (W*W floats) in place. Returns GPU time in ms when the adapter supports timestamp queries.
    pub async fn run(
        &self,
        gpu: &Gpu,
        h: &mut [f32],
        iterations: u32,
        talus: f32,
    ) -> Result<Timing, String> {
        if h.len() != W * W {
            return Err(format!(
                "height field must be {} floats, got {}",
                W * W,
                h.len()
            ));
        }
        let (d, q) = (&gpu.device, &gpu.queue);
        let bytes = (W * W * 4) as u64;
        let params = d.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("params"),
            contents: bytemuck::bytes_of(&Params {
                w: W as u32,
                n: N as u32,
                talus,
                k: K,
            }),
            usage: wgpu::BufferUsages::UNIFORM,
        });
        let usage = wgpu::BufferUsages::STORAGE
            | wgpu::BufferUsages::COPY_SRC
            | wgpu::BufferUsages::COPY_DST;
        let a = d.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("h-a"),
            contents: bytemuck::cast_slice(h),
            usage,
        });
        let b = d.create_buffer(&wgpu::BufferDescriptor {
            label: Some("h-b"),
            size: bytes,
            usage,
            mapped_at_creation: false,
        });
        let read = d.create_buffer(&wgpu::BufferDescriptor {
            label: Some("read"),
            size: bytes,
            usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let bg = |s: &wgpu::Buffer, t: &wgpu::Buffer| {
            d.create_bind_group(&wgpu::BindGroupDescriptor {
                label: None,
                layout: &self.layout,
                entries: &[
                    wgpu::BindGroupEntry {
                        binding: 0,
                        resource: params.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 1,
                        resource: s.as_entire_binding(),
                    },
                    wgpu::BindGroupEntry {
                        binding: 2,
                        resource: t.as_entire_binding(),
                    },
                ],
            })
        };
        let (ab, ba) = (bg(&a, &b), bg(&b, &a));
        let ts = if gpu.timestamps {
            Some((
                d.create_query_set(&wgpu::QuerySetDescriptor {
                    label: None,
                    ty: wgpu::QueryType::Timestamp,
                    count: 2,
                }),
                d.create_buffer(&wgpu::BufferDescriptor {
                    label: None,
                    size: 16,
                    usage: wgpu::BufferUsages::QUERY_RESOLVE | wgpu::BufferUsages::COPY_SRC,
                    mapped_at_creation: false,
                }),
                d.create_buffer(&wgpu::BufferDescriptor {
                    label: None,
                    size: 16,
                    usage: wgpu::BufferUsages::MAP_READ | wgpu::BufferUsages::COPY_DST,
                    mapped_at_creation: false,
                }),
            ))
        } else {
            None
        };
        let mut enc = d.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("thermal"),
        });
        {
            let tw = ts
                .as_ref()
                .map(|(qs, _, _)| wgpu::ComputePassTimestampWrites {
                    query_set: qs,
                    beginning_of_pass_write_index: Some(0),
                    end_of_pass_write_index: Some(1),
                });
            let mut pass = enc.begin_compute_pass(&wgpu::ComputePassDescriptor {
                label: Some("thermal"),
                timestamp_writes: tw,
            });
            pass.set_pipeline(&self.pipeline);
            let groups = (W as u32).div_ceil(8);
            for i in 0..iterations {
                pass.set_bind_group(0, if i % 2 == 0 { &ab } else { &ba }, &[]);
                pass.dispatch_workgroups(groups, groups, 1);
            }
        }
        // after an odd number of iterations the result is in `b`
        enc.copy_buffer_to_buffer(
            if iterations.is_multiple_of(2) { &a } else { &b },
            0,
            &read,
            0,
            bytes,
        );
        if let Some((qs, res, rd)) = &ts {
            enc.resolve_query_set(qs, 0..2, res, 0);
            enc.copy_buffer_to_buffer(res, 0, rd, 0, 16);
        }
        q.submit([enc.finish()]);
        let out = readback::map_read(d, &read, bytes).await?;
        h.copy_from_slice(bytemuck::cast_slice(&out));
        let gpu_ms = match &ts {
            Some((_, _, rd)) => {
                let t = readback::map_read(d, rd, 16).await?;
                let t: &[u64] = bytemuck::cast_slice(&t);
                Some(t[1].saturating_sub(t[0]) as f64 * q.get_timestamp_period() as f64 / 1.0e6)
            }
            None => None,
        };
        Ok(Timing { gpu_ms })
    }
}

#[cfg(all(test, not(target_arch = "wasm32")))]
mod tests {
    use super::*;
    use n0_scene::{erosion, terrain};
    /// Skips (with a message) when the machine has no adapter, so CI without a GPU stays green.
    #[test]
    fn gpu_matches_cpu_reference() {
        let Ok(gpu) = pollster::block_on(Gpu::new()) else {
            eprintln!("no adapter, skipping");
            return;
        };
        eprintln!("adapter: {}", gpu.caps.to_json());
        let mut h = vec![0f32; W * W];
        terrain::generate(101, terrain::Preset::Highlands, &mut h);
        let mut cpu = h.clone();
        let mut scratch = h.clone();
        erosion::thermal(&mut cpu, &mut scratch, 25, 0.35);
        let k = ThermalErosion::new(&gpu);
        let t0 = std::time::Instant::now();
        let t = pollster::block_on(k.run(&gpu, &mut h, 25, 0.35)).unwrap();
        eprintln!(
            "gpu 25 iterations: wall {:?}, gpu_ms {:?}",
            t0.elapsed(),
            t.gpu_ms
        );
        let max = cpu
            .iter()
            .zip(&h)
            .map(|(a, b)| (a - b).abs())
            .fold(0f32, f32::max);
        assert!(max < 1e-4, "max diff {max}");
        // odd count exercises the other ping-pong parity
        let mut h2 = vec![0f32; W * W];
        terrain::generate(7, terrain::Preset::Coast, &mut h2);
        let mut c2 = h2.clone();
        erosion::thermal(&mut c2, &mut scratch, 7, 0.2);
        pollster::block_on(k.run(&gpu, &mut h2, 7, 0.2)).unwrap();
        assert!(c2.iter().zip(&h2).all(|(a, b)| (a - b).abs() < 1e-4));
    }
}
