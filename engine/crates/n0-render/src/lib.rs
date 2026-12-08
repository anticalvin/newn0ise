//! GPU side of the engine on wgpu / WGSL: device initialisation with capability detection, and compute kernels.
//! Compute is used where the work is massively parallel and the result is consumed once (thermal erosion of the 257x257
//! heightfield: one upload, all iterations in one submission, one readback). Rendering stays on three.js until Phase 2.
mod caps;
pub mod frame;
mod readback;
pub mod thermal;
pub mod view;
pub use caps::Capabilities;
pub use frame::Renderer;
use std::sync::Arc;
pub use view::View;

pub struct Gpu {
    pub device: Arc<wgpu::Device>,
    pub queue: Arc<wgpu::Queue>,
    pub caps: Capabilities,
    pub timestamps: bool,
}

impl Gpu {
    /// Request an adapter and device. Returns a readable error (not a panic) when WebGPU is unavailable so the caller can fall back.
    pub async fn new() -> Result<Gpu, String> {
        let instance = wgpu::Instance::new(&wgpu::InstanceDescriptor {
            backends: wgpu::Backends::PRIMARY,
            ..Default::default()
        });
        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                compatible_surface: None,
                force_fallback_adapter: false,
            })
            .await
            .ok_or_else(|| "no WebGPU adapter available".to_string())?;
        let want = wgpu::Features::TIMESTAMP_QUERY & adapter.features();
        let (device, queue) = adapter
            .request_device(
                &wgpu::DeviceDescriptor {
                    label: Some("n0"),
                    required_features: want,
                    required_limits: adapter.limits(),
                    memory_hints: wgpu::MemoryHints::Performance,
                },
                None,
            )
            .await
            .map_err(|e| format!("device request failed: {e}"))?;
        let caps = Capabilities::from_adapter(&adapter);
        Ok(Gpu {
            device: Arc::new(device),
            queue: Arc::new(queue),
            caps,
            timestamps: want.contains(wgpu::Features::TIMESTAMP_QUERY),
        })
    }
}
