use serde::Serialize;
/// What the adapter can do, as plain JSON for the host (telemetry, feature gating, bug reports).
#[derive(Serialize, Clone, Debug)]
pub struct Capabilities {
    pub backend: String,
    pub name: String,
    pub vendor: u32,
    pub device_type: String,
    pub driver: String,
    pub timestamp_query: bool,
    pub shader_f16: bool,
    pub indirect_first_instance: bool,
    pub max_buffer_size: u64,
    pub max_storage_buffer_binding_size: u32,
    pub max_texture_dimension_2d: u32,
    pub max_compute_invocations_per_workgroup: u32,
    pub max_compute_workgroup_size: [u32; 3],
    pub max_bind_groups: u32,
}
impl Capabilities {
    pub fn from_adapter(a: &wgpu::Adapter) -> Self {
        let (i, l, f) = (a.get_info(), a.limits(), a.features());
        Self {
            backend: format!("{:?}", i.backend),
            name: i.name,
            vendor: i.vendor,
            device_type: format!("{:?}", i.device_type),
            driver: i.driver,
            timestamp_query: f.contains(wgpu::Features::TIMESTAMP_QUERY),
            shader_f16: f.contains(wgpu::Features::SHADER_F16),
            indirect_first_instance: f.contains(wgpu::Features::INDIRECT_FIRST_INSTANCE),
            max_buffer_size: l.max_buffer_size,
            max_storage_buffer_binding_size: l.max_storage_buffer_binding_size,
            max_texture_dimension_2d: l.max_texture_dimension_2d,
            max_compute_invocations_per_workgroup: l.max_compute_invocations_per_workgroup,
            max_compute_workgroup_size: [
                l.max_compute_workgroup_size_x,
                l.max_compute_workgroup_size_y,
                l.max_compute_workgroup_size_z,
            ],
            max_bind_groups: l.max_bind_groups,
        }
    }
    pub fn to_json(&self) -> String {
        serde_json::to_string(self).unwrap_or_else(|_| "{}".into())
    }
}
