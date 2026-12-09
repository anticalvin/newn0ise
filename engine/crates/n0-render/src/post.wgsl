// n0-render post: physically based bloom chain (13-tap down, tent up) and the final grade (ACES, night tint, vignette, grain).
struct U {
  view: mat4x4<f32>, proj: mat4x4<f32>, ivp: mat4x4<f32>, lvp: mat4x4<f32>,
  cam: vec4<f32>,      // xyz, time
  sun: vec4<f32>,      // direction to the light (sun or moon), illuminance
  sun_col: vec4<f32>,  // rgb, near plane
  env: vec4<f32>,      // wetness 0..1, water level (-1e9 = none), fog density, exposure
  misc: vec4<f32>,     // light count, ortho camera, shadow texel (m), rain 0..1
  screen: vec4<f32>,   // w, h, 1/w, 1/h
  sky_sun: vec4<f32>,  // true sun direction (for the sky; may be below the horizon), sun disk intensity
}
struct FV { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }
@vertex fn vs_full(@builtin(vertex_index) vi: u32) -> FV {
  let p = vec2<f32>(f32((vi << 1u) & 2u), f32(vi & 2u)); var o: FV; o.pos = vec4<f32>(p * 2.0 - 1.0, 0.0, 1.0); o.uv = vec2<f32>(p.x, 1.0 - p.y); return o;
}
// ---------- post: bloom chain + grade ----------
struct PU { texel: vec4<f32> }   // source texel size xy, unused
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var psmp: sampler;
@group(0) @binding(2) var<uniform> pu: PU;
fn tap(uv: vec2<f32>, o: vec2<f32>) -> vec3<f32> { return textureSampleLevel(src, psmp, uv + o * pu.texel.xy, 0.0).rgb; }
@fragment fn fs_down(v: FV) -> @location(0) vec4<f32> {   // 13-tap downsample (Jimenez 2014); the first pass clamps fireflies
  let uv = v.uv; let a = tap(uv, vec2(-2.0, -2.0)); let b = tap(uv, vec2(0.0, -2.0)); let c = tap(uv, vec2(2.0, -2.0)); let d = tap(uv, vec2(-1.0, -1.0)); let e = tap(uv, vec2(1.0, -1.0));
  let f = tap(uv, vec2(-2.0, 0.0)); let g = tap(uv, vec2(0.0, 0.0)); let h = tap(uv, vec2(2.0, 0.0)); let i = tap(uv, vec2(-1.0, 1.0)); let j = tap(uv, vec2(1.0, 1.0));
  let k = tap(uv, vec2(-2.0, 2.0)); let l = tap(uv, vec2(0.0, 2.0)); let m = tap(uv, vec2(2.0, 2.0));
  var r = (d + e + i + j) * 0.125 + (a + c + k + m) * 0.03125 + (b + f + h + l) * 0.0625 + g * 0.125;
  if (pu.texel.z > 0.5) { r = min(r, vec3<f32>(64.0)); }
  return vec4<f32>(r, 1.0);
}
@fragment fn fs_up(v: FV) -> @location(0) vec4<f32> {   // 3x3 tent upsample, added onto the next larger mip
  let uv = v.uv; var r = tap(uv, vec2(0.0, 0.0)) * 4.0;
  r += (tap(uv, vec2(-1.0, 0.0)) + tap(uv, vec2(1.0, 0.0)) + tap(uv, vec2(0.0, -1.0)) + tap(uv, vec2(0.0, 1.0))) * 2.0;
  r += tap(uv, vec2(-1.0, -1.0)) + tap(uv, vec2(1.0, -1.0)) + tap(uv, vec2(-1.0, 1.0)) + tap(uv, vec2(1.0, 1.0));
  return vec4<f32>(r / 16.0, 1.0);
}
@group(0) @binding(3) var bloom: texture_2d<f32>;
@group(0) @binding(4) var<uniform> gu: U;
fn aces(x: vec3<f32>) -> vec3<f32> {   // Hill's ACES fit (RRT+ODT)
  let m1 = mat3x3<f32>(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  let m2 = mat3x3<f32>(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  let v = m1 * x; let a = v * (v + 0.0245786) - 0.000090537; let b = v * (0.983729 * v + 0.4329510) + 0.238081; return clamp(m2 * (a / b), vec3(0.0), vec3(1.0));
}
@fragment fn fs_composite(v: FV) -> @location(0) vec4<f32> {
  let hdr = textureSampleLevel(src, psmp, v.uv, 0.0).rgb; let bl = textureSampleLevel(bloom, psmp, v.uv, 0.0).rgb;
  // auto exposure: log-average luminance of the 1/32-res bloom mip (pure downsample, before any upsampling), key 0.18
  var ls = 0.0; for (var j = 0; j < 4; j++) { for (var i = 0; i < 4; i++) { let s = textureSampleLevel(bloom, psmp, vec2<f32>((f32(i) + 0.5) / 4.0, (f32(j) + 0.5) / 4.0), 4.0).rgb; ls += log(max(dot(s, vec3(0.2126, 0.7152, 0.0722)), 1e-4)); } }
  let auto_ev = clamp(0.16 / exp(ls / 16.0), 0.4, 10.0);
  var c = mix(hdr, bl, 0.045) * auto_ev * gu.env.w;
  c = aces(c);
  let night = 1.0 - smoothstep(-0.1, 0.15, gu.sky_sun.y); let lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, mix(vec3(lum), c, 0.75) * vec3(0.92, 0.98, 1.08), night * 0.6);   // night: cooler, less saturated (Purkinje-ish)
  let q = v.uv - 0.5; c *= 1.0 - dot(q, q) * 0.55;                              // vignette
  let g = fract(sin(dot(v.pos.xy + gu.cam.w * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += g * 0.012;   // film grain
  return vec4<f32>(pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}
