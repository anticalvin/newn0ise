// Thermal (talus) erosion, one thread per heightfield cell. Gather form: each thread reads its four neighbours and writes
// only its own cell, so there are no atomics and the result equals the CPU reference in n0-scene::erosion.
struct Params { w: u32, n: u32, talus: f32, k: f32 }
@group(0) @binding(0) var<uniform> p: Params;
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst: array<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.w || gid.y >= p.w) { return; }
  let id = gid.y * p.w + gid.x;
  let c = src[id];
  if (gid.x < 1u || gid.y < 1u || gid.x >= p.n || gid.y >= p.n) { dst[id] = c; return; }
  var delta = 0.0;
  var nb = array<f32, 4>(src[id - 1u], src[id + 1u], src[id - p.w], src[id + p.w]);
  for (var q = 0u; q < 4u; q = q + 1u) {
    let d = c - nb[q];
    if (d > p.talus) { delta = delta - (d - p.talus) * p.k; }
    else if (-d > p.talus) { delta = delta + (-d - p.talus) * p.k; }
  }
  dst[id] = c + delta;
}
