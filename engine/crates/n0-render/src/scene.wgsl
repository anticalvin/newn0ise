// Terrain, sea and grass for the WebGPU view. Terrain vertices are pulled from the height storage buffer (no vertex buffer).
struct U { vp: mat4x4<f32>, cam: vec4<f32>, sun: vec4<f32>, params: vec4<f32> }   // params: time, water level, fog, unused
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read> hs: array<f32>;
@group(0) @binding(2) var paint: texture_2d<f32>;
@group(0) @binding(3) var smp: sampler;
const N: i32 = 256; const W: u32 = 257u; const S: f32 = 256.0;
const SKY: vec3<f32> = vec3<f32>(0.55, 0.70, 0.86);

fn hget(i: i32, j: i32) -> f32 { return hs[u32(clamp(j, 0, N)) * W + u32(clamp(i, 0, N))]; }
fn clip(wp: vec3<f32>) -> vec4<f32> { var p = u.vp * vec4<f32>(wp, 1.0); p.z = (p.z + p.w) * 0.5; return p; }   // three clip z is -1..1, wgpu wants 0..1
fn aces(x: vec3<f32>) -> vec3<f32> { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3<f32>(0.0), vec3<f32>(1.0)); }
fn finish(c: vec3<f32>, wp: vec3<f32>) -> vec3<f32> {
  let t = aces(c * 0.9); let g = pow(t, vec3<f32>(1.0 / 2.2));
  let f = 1.0 - exp(-length(wp - u.cam.xyz) * u.params.z); return mix(g, SKY, f);
}

struct TV { @builtin(position) pos: vec4<f32>, @location(0) wp: vec3<f32>, @location(1) n: vec3<f32> }
@vertex fn vs_terrain(@builtin(vertex_index) vi: u32) -> TV {
  let i = i32(vi % W); let j = i32(vi / W);
  let wp = vec3<f32>((f32(i) / f32(N) - 0.5) * S, hs[vi], (f32(j) / f32(N) - 0.5) * S);
  let n = normalize(vec3<f32>(hget(i - 1, j) - hget(i + 1, j), 2.0 * S / f32(N), hget(i, j - 1) - hget(i, j + 1)));
  var o: TV; o.pos = clip(wp); o.wp = wp; o.n = n; return o;
}
@fragment fn fs_terrain(v: TV) -> @location(0) vec4<f32> {
  let n = normalize(v.n); let p = textureSampleLevel(paint, smp, v.wp.xz / S + 0.5, 0.0);
  let slope = 1.0 - n.y; let h = v.wp.y; let wl = u.params.y;
  let sand = vec3<f32>(0.58, 0.46, 0.28); let rock = vec3<f32>(0.16, 0.145, 0.13); let grass = vec3<f32>(0.075, 0.11, 0.03);
  let rockW = clamp(smoothstep(0.30, 0.48, slope + p.r * 0.7 - p.b * 0.7), 0.0, 1.0);
  var grassW = clamp(smoothstep(1.5, 2.8, h) * (1.0 - smoothstep(0.20, 0.34, slope)) + p.g, 0.0, 1.0) * (1.0 - p.b); grassW = grassW * (1.0 - rockW);
  var col = mix(mix(sand, grass, grassW), rock, rockW);
  let wet = 1.0 - smoothstep(wl - 0.02, wl + 0.35, h); col = mix(col, col * vec3<f32>(0.5, 0.46, 0.43), wet);
  let l = max(dot(n, u.sun.xyz), 0.0);
  return vec4<f32>(finish(col * (vec3<f32>(1.0, 0.95, 0.85) * l * 1.3 + vec3<f32>(0.2, 0.24, 0.32)), v.wp), 1.0);
}

struct WV { @builtin(position) pos: vec4<f32>, @location(0) wp: vec3<f32> }
@vertex fn vs_water(@builtin(vertex_index) vi: u32) -> WV {
  var q = array<vec2<f32>, 6>(vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0));
  let wp = vec3<f32>(q[vi].x * 1500.0, u.params.y, q[vi].y * 1500.0); var o: WV; o.pos = clip(wp); o.wp = wp; return o;
}
@fragment fn fs_water(v: WV) -> @location(0) vec4<f32> {
  let e = normalize(u.cam.xyz - v.wp); let fr = pow(1.0 - clamp(e.y, 0.0, 1.0), 3.0);
  let deep = vec3<f32>(0.03, 0.17, 0.24); let c = mix(deep, SKY * 0.9, fr * 0.8);
  return vec4<f32>(finish(c, v.wp), mix(0.72, 0.96, fr));
}

struct GV { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, @location(1) col: vec3<f32>, @location(2) wp: vec3<f32> }
@vertex fn vs_grass(@location(0) p: vec3<f32>, @location(1) uv: vec2<f32>, @location(2) m0: vec4<f32>, @location(3) m1: vec4<f32>, @location(4) m2: vec4<f32>, @location(5) m3: vec4<f32>, @location(6) col: vec3<f32>) -> GV {
  let m = mat4x4<f32>(m0, m1, m2, m3); var w = m * vec4<f32>(p, 1.0);
  let sway = sin(u.params.x * 2.0 + w.x * 0.7 + w.z * 0.5) * 0.12 * p.y * 0.4; w.x = w.x + sway;
  var o: GV; o.pos = clip(w.xyz); o.uv = uv; o.col = col; o.wp = w.xyz; return o;
}
@fragment fn fs_grass(v: GV) -> @location(0) vec4<f32> {
  if (abs(v.uv.x - 0.5) > 0.5 * v.uv.y + 0.04) { discard; }
  let c = mix(vec3<f32>(0.035, 0.05, 0.015), vec3<f32>(0.13, 0.17, 0.05), 1.0 - v.uv.y) * v.col;
  return vec4<f32>(finish(c * (vec3<f32>(1.0, 0.95, 0.85) * 1.6 + vec3<f32>(0.32, 0.38, 0.5)), v.wp), 1.0);
}
