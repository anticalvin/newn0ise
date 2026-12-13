// n0-render full-scene frame: HDR, reversed-Z, physical sky LUT, sun/moon shadows, PBR (GGX), wet surfaces and puddles,
// a light list (point + spot), height fog with sun in-scatter, water, bloom chain and an ACES grade.
struct U {
  view: mat4x4<f32>, proj: mat4x4<f32>, ivp: mat4x4<f32>, lvp: array<mat4x4<f32>, 3>,   // lvp: one light matrix per shadow cascade
  cam: vec4<f32>,      // xyz, time
  sun: vec4<f32>,      // direction to the light (sun or moon), illuminance
  sun_col: vec4<f32>,  // rgb, near plane
  env: vec4<f32>,      // wetness 0..1, water level (-1e9 = none), fog density, exposure
  misc: vec4<f32>,     // light count, ortho camera, shadow texel (m), rain 0..1
  screen: vec4<f32>,   // w, h, 1/w, 1/h
  sky_sun: vec4<f32>,  // true sun direction (for the sky; may be below the horizon), sun disk intensity
  casc: vec4<f32>,     // shadow cascade radii (m), cascade 0..2
  clus: vec4<f32>,     // light cluster near, far, slices / ln(far / near)
}
struct Light { pos_range: vec4<f32>, col: vec4<f32>, dir_cone: vec4<f32> }   // col.w: 0 point, 1 spot; dir_cone.w: cos(outer)
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var sky_lut: texture_2d<f32>;
@group(0) @binding(2) var lin: sampler;
@group(0) @binding(3) var shadow_map: texture_depth_2d_array;
@group(0) @binding(4) var shadow_cmp: sampler_comparison;
@group(0) @binding(5) var<storage, read> lights: array<Light>;
@group(0) @binding(6) var atlas: texture_2d_array<f32>;   // albedo + emissive layers (sRGB, mipmapped); an instance with kind = 4 + layer samples one (0 plain, 1 terrain, 2 streamed-world facade)
@group(0) @binding(7) var data_atlas: texture_2d_array<f32>;   // linear: normal maps, ORM maps, packed detail sets (R albedo luminance, G roughness, B height)
@group(0) @binding(8) var tex_smp: sampler;
@group(0) @binding(10) var<storage, read> cl_ranges: array<vec2<u32>>;   // per light cluster: first index, count
@group(0) @binding(11) var<storage, read> cl_index: array<u32>;
const CX: u32 = 16u; const CY: u32 = 9u; const CZ: u32 = 24u;
@group(0) @binding(9) var<storage, read> palette: array<mat4x4<f32>>;   // this frame's joint matrices; an instance's t1.w is its first one (-1 = not skinned)   // repeat, trilinear, anisotropic

const PI: f32 = 3.14159265;

// ---------- atmosphere (single scattering, Rayleigh + Mie) ----------
const RE: f32 = 6360e3; const RA: f32 = 6460e3; const HR: f32 = 8000.0; const HM: f32 = 1200.0;
const BR: vec3<f32> = vec3<f32>(5.8e-6, 13.5e-6, 33.1e-6); const BM: f32 = 21e-6;
fn ray_sphere(o: vec3<f32>, d: vec3<f32>, r: f32) -> f32 { let b = dot(o, d); let c = dot(o, o) - r * r; let h = b * b - c; if (h < 0.0) { return -1.0; } return -b + sqrt(h); }
fn atmosphere(d: vec3<f32>, s: vec3<f32>) -> vec3<f32> {
  let o = vec3<f32>(0.0, RE + 2.0, 0.0); let tmax = ray_sphere(o, d, RA); let n = 12; let ds = tmax / f32(n);
  var sr = vec3<f32>(0.0); var sm = vec3<f32>(0.0); var odr = 0.0; var odm = 0.0;
  let mu = dot(d, s); let pr = 3.0 / (16.0 * PI) * (1.0 + mu * mu); let g = 0.76; let pm = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + mu * mu)) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  for (var i = 0; i < n; i++) {
    let p = o + d * (ds * (f32(i) + 0.5)); let h = length(p) - RE; let hr = exp(-h / HR) * ds; let hm = exp(-h / HM) * ds; odr += hr; odm += hm;
    let tl = ray_sphere(p, s, RA); let dl = tl / 4.0; var lr = 0.0; var lm = 0.0; var ok = true;
    for (var j = 0; j < 4; j++) { let q = p + s * (dl * (f32(j) + 0.5)); let hl = length(q) - RE; if (hl < 0.0) { ok = false; break; } lr += exp(-hl / HR) * dl; lm += exp(-hl / HM) * dl; }
    if (ok) { let tau = BR * (odr + lr) + BM * 1.1 * (odm + lm); let att = exp(-tau); sr += att * hr; sm += att * hm; }
  }
  return 20.0 * (sr * BR * pr + sm * BM * pm);
}
fn stars(d: vec3<f32>) -> vec3<f32> {
  let q = floor(d * 300.0); let h = fract(sin(dot(q, vec3<f32>(12.9898, 78.233, 37.719))) * 43758.5453);
  return vec3<f32>(select(0.0, pow(h, 80.0) * 3.0, d.y > 0.0));
}
// sky-view LUT: equirect, elevation squeezed toward the horizon where the colour changes fastest
fn lut_uv(d: vec3<f32>) -> vec2<f32> { let el = asin(clamp(d.y, -1.0, 1.0)); let v = 0.5 - 0.5 * sign(el) * sqrt(abs(el) / (PI * 0.5)); return vec2<f32>(atan2(d.z, d.x) / (2.0 * PI) + 0.5, v); }
fn lut_dir(uv: vec2<f32>) -> vec3<f32> { let a = (uv.x - 0.5) * 2.0 * PI; let t = (0.5 - uv.y) * 2.0; let el = sign(t) * t * t * PI * 0.5; return vec3<f32>(cos(el) * cos(a), sin(el), cos(el) * sin(a)); }
fn sky(d: vec3<f32>) -> vec3<f32> { return textureSampleLevel(sky_lut, lin, lut_uv(d), 0.0).rgb; }

struct FV { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }
@vertex fn vs_full(@builtin(vertex_index) vi: u32) -> FV {
  let p = vec2<f32>(f32((vi << 1u) & 2u), f32(vi & 2u)); var o: FV; o.pos = vec4<f32>(p * 2.0 - 1.0, 0.0, 1.0); o.uv = vec2<f32>(p.x, 1.0 - p.y); return o;
}
@fragment fn fs_sky_lut(v: FV) -> @location(0) vec4<f32> {
  let d = lut_dir(v.uv); let s = normalize(u.sky_sun.xyz);
  var c: vec3<f32>;
  if (d.y >= 0.0) { c = atmosphere(d, s); }
  else { let h = atmosphere(normalize(vec3<f32>(d.x, 0.002, d.z)), s); c = h * 0.35; }   // below the horizon: dimmed horizon haze (ground bounce)
  let moon = normalize(-s); c += atmosphere(d, moon) * 0.006 + vec3<f32>(0.0006, 0.0009, 0.0018);   // moonlit sky + airglow floor
  return vec4<f32>(c, 1.0);
}
@fragment fn fs_sky(v: FV) -> @location(0) vec4<f32> {
  let ndc = vec4<f32>(v.uv.x * 2.0 - 1.0, 1.0 - v.uv.y * 2.0, 0.5, 1.0); let w = u.ivp * ndc; let d = normalize(w.xyz / w.w - u.cam.xyz);
  var c = sky(d); let s = normalize(u.sky_sun.xyz); let mu = dot(d, s);
  let disk = smoothstep(0.99995, 0.99998, mu) * u.sky_sun.w; c += disk * sky(s) * 400.0 + disk * vec3<f32>(30.0, 27.0, 22.0) * clamp(s.y * 8.0 + 0.2, 0.0, 1.0);
  let dark = 1.0 - smoothstep(-0.12, 0.05, s.y); c += stars(d) * dark * (1.0 - u.misc.w);
  let m = normalize(-s); c += smoothstep(0.99990, 0.99994, dot(d, m)) * vec3<f32>(1.6, 1.7, 1.9) * dark;   // moon
  return vec4<f32>(fog_far(c, d), 1.0);
}

// ---------- shared lighting ----------
fn hash2(p: vec2<f32>) -> f32 { return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453); }
fn vnoise(p: vec2<f32>) -> f32 { let i = floor(p); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2<f32>(1.0, 0.0)), w.x), mix(hash2(i + vec2<f32>(0.0, 1.0)), hash2(i + vec2<f32>(1.0, 1.0)), w.x), w.y); }
fn fog_far(c: vec3<f32>, d: vec3<f32>) -> vec3<f32> { let k = u.env.z * 900.0 * exp(-max(d.y, 0.0) * 6.0); return mix(c, fog_col(d), clamp(k, 0.0, 0.85)); }
fn fog_col(d: vec3<f32>) -> vec3<f32> {
  let s = normalize(u.sun.xyz); let mu = max(dot(d, s), 0.0); let g = 0.7; let hg = (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  return sky(normalize(vec3<f32>(d.x, 0.08, d.z))) * 0.9 + u.sun_col.rgb * u.sun.w * hg * 0.6;
}
fn apply_fog(c: vec3<f32>, wp: vec3<f32>) -> vec3<f32> {
  let r = wp - u.cam.xyz; let dist = length(r); let d = r / max(dist, 1e-3);
  let b = 0.06; let base = u.env.z * exp(-b * max(u.cam.y, 0.0));   // exponential height fog, integrated along the view ray
  var od = base * dist; if (abs(r.y) > 0.01) { od = base * (1.0 - exp(-b * r.y)) / (b * r.y) * dist; }
  let f = 1.0 - exp(-od); return mix(c, fog_col(d), clamp(f, 0.0, 1.0));
}
// one cascade: (pcf, edge weight): edge is 0 outside the map and 1 away from its border
fn shadow_cascade(wp: vec3<f32>, n: vec3<f32>, i: i32) -> vec2<f32> {
  let texel = 2.0 * u.casc[i] / f32(textureDimensions(shadow_map).x);
  let p = u.lvp[i] * vec4<f32>(wp + n * texel * 1.5, 1.0); let q = p.xyz / p.w; let uv = vec2<f32>(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5);
  if (any(uv < vec2<f32>(0.0)) || any(uv > vec2<f32>(1.0)) || q.z > 1.0) { return vec2<f32>(1.0, 0.0); }
  let t = 1.0 / f32(textureDimensions(shadow_map).x); var s = 0.0;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { s += textureSampleCompareLevel(shadow_map, shadow_cmp, uv + vec2<f32>(f32(x), f32(y)) * t * 1.2, i, q.z); } }
  let edge = smoothstep(0.0, 0.1, min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y)));
  return vec2<f32>(s / 9.0, edge);
}
// 3 nested cascades, blended across each cascade's border; later cascades are only sampled inside the blend band
fn shadow(wp: vec3<f32>, n: vec3<f32>) -> f32 {
  let a = shadow_cascade(wp, n, 0); if (a.y >= 1.0) { return a.x; }
  let b = shadow_cascade(wp, n, 1); var r = mix(1.0, b.x, b.y);
  if (b.y < 1.0) { let c = shadow_cascade(wp, n, 2); r = mix(mix(1.0, c.x, c.y), b.x, b.y); }
  return mix(r, a.x, a.y);
}
fn d_ggx(nh: f32, a: f32) -> f32 { let a2 = a * a; let d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
fn v_smith(nv: f32, nl: f32, a: f32) -> f32 { let k = a * 0.5; return 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
fn f_schlick(f0: vec3<f32>, c: f32) -> vec3<f32> { return f0 + (1.0 - f0) * pow(1.0 - c, 5.0); }
fn brdf(n: vec3<f32>, v: vec3<f32>, l: vec3<f32>, alb: vec3<f32>, rough: f32, metal: f32) -> vec3<f32> {
  let h = normalize(v + l); let nl = max(dot(n, l), 0.0); let nv = max(dot(n, v), 1e-3); let a = max(rough * rough, 0.002);
  let f0 = mix(vec3<f32>(0.04), alb, metal); let f = f_schlick(f0, max(dot(h, v), 0.0));
  let spec = d_ggx(max(dot(n, h), 0.0), a) * v_smith(nv, nl, a) * f; let diff = (1.0 - f) * (1.0 - metal) * alb / PI;
  return (diff + spec) * nl;
}
struct Surf { alb: vec3<f32>, rough: f32, metal: f32, n: vec3<f32>, emis: vec3<f32>, ao: f32 }
fn shade(wp: vec3<f32>, s: Surf, fp: vec2<f32>) -> vec3<f32> {
  let v = normalize(u.cam.xyz - wp); let n = s.n; let l = normalize(u.sun.xyz);
  var c = brdf(n, v, l, s.alb, s.rough, s.metal) * u.sun_col.rgb * u.sun.w * shadow(wp, n);
  // clustered lights: this pixel's screen tile and depth slice name the short list of lights that can reach it
  let vz = -(u.view * vec4<f32>(wp, 1.0)).z; let sl = u32(clamp(floor(log(max(vz, u.clus.x) / u.clus.x) * u.clus.z), 0.0, f32(CZ) - 1.0));
  let cx = min(u32(fp.x * u.screen.z * f32(CX)), CX - 1u); let cy = min(u32(fp.y * u.screen.w * f32(CY)), CY - 1u);
  let cr = cl_ranges[cx + CX * (cy + CY * sl)];
  for (var k = 0u; k < cr.y; k++) {
    let L = lights[cl_index[cr.x + k]]; let dv = L.pos_range.xyz - wp; let d2 = dot(dv, dv); let r = L.pos_range.w; if (d2 > r * r) { continue; }
    let ld = dv * inverseSqrt(d2); var att = 1.0 / max(d2, 0.01); let win = clamp(1.0 - pow(d2 / (r * r), 2.0), 0.0, 1.0); att *= win * win;
    if (L.col.w > 0.5) { let cd = dot(-ld, L.dir_cone.xyz); att *= smoothstep(L.dir_cone.w, mix(L.dir_cone.w, 1.0, 0.25), cd); }
    c += brdf(n, v, ld, s.alb, s.rough, s.metal) * L.col.rgb * att;
  }
  // image-based light from the live sky LUT: diffuse from the hemisphere around n, specular along the reflection (roughness blurs toward diffuse)
  let up = sky(vec3<f32>(0.0, 1.0, 0.0)); let side = sky(normalize(vec3<f32>(n.x, max(n.y, 0.05), n.z)));
  let ground = (sky(vec3<f32>(0.0, 0.2, 1.0)) * 0.5 + u.sun_col.rgb * u.sun.w * 0.02 * max(l.y, 0.0)) * 0.3;
  let irr = mix(ground, mix(side, up, 0.5), n.y * 0.5 + 0.5) * PI * 0.9;
  let f0 = mix(vec3<f32>(0.04), s.alb, s.metal); let nv = max(dot(n, v), 1e-3);
  let fr = f0 + (max(vec3<f32>(1.0 - s.rough), f0) - f0) * pow(1.0 - nv, 5.0);
  let r = reflect(-v, n); let spec_env = mix(sky(normalize(vec3<f32>(r.x, max(r.y, 0.02), r.z))), irr / PI, s.rough * s.rough);
  let ao = mix(0.55, 1.0, n.y * 0.5 + 0.5) * s.ao;   // until GTAO lands: cheap orientation occlusion
  c += ((1.0 - fr) * (1.0 - s.metal) * s.alb / PI * irr + fr * spec_env * (1.0 - s.rough * 0.7)) * ao;
  return c + s.emis;
}
// rain: wet darkening and lower roughness everywhere, puddles with ripples on flat ground
fn wet(s: Surf, wp: vec3<f32>, flat_n: vec3<f32>, hgt: f32, px: f32) -> Surf {   // px: metres per pixel here (ripples fade out when they are finer than a pixel)
  var o = s; let w = u.env.x; if (w <= 0.0) { return o; }
  let flatness = smoothstep(0.92, 0.99, flat_n.y);
  // wet film: porous surfaces darken; flat dull ones (asphalt, paving) turn glossy so the sky and lamps reflect in them
  let porous = 1.0 - o.metal; o.alb = o.alb * mix(1.0, 0.45, w * porous * (1.0 - o.rough * 0.2)); o.rough = mix(o.rough, min(o.rough * 0.35, mix(0.35, 0.16, flatness)), w);
  // puddles gather in the low parts of a surface's own relief (hgt, 0.5 when it has none) and in large-scale hollows
  let pud = smoothstep(0.62 - 0.22 * w, 0.78 - 0.22 * w, vnoise(wp.xz * 0.35) * 0.7 + vnoise(wp.xz * 1.7) * 0.3 + (0.5 - hgt) * 0.5 * w) * flatness * w;
  if (pud > 0.01) {
    var rn = vec2<f32>(0.0); let t = u.cam.w;
    for (var k = 0; k < 3; k++) {   // three layers of expanding rings in hashed cells
      let cs = 0.28 + f32(k) * 0.11; let g = wp.xz / cs + f32(k) * 7.3; let id = floor(g); let fp = fract(g) - 0.5 - (vec2<f32>(hash2(id), hash2(id + 3.1)) - 0.5) * 0.6;
      let ph = fract(t * 0.9 + hash2(id + 9.7)); let d = length(fp); let ring = sin((d - ph * 0.5) * 60.0) * smoothstep(0.5 * ph + 0.05, 0.5 * ph, d) * (1.0 - ph) * u.misc.w * (1.0 - smoothstep(0.02, 0.1, px));
      rn += fp / max(d, 1e-3) * ring;
    }
    o.n = normalize(mix(o.n, normalize(vec3<f32>(rn.x * 0.1, 1.0, rn.y * 0.1)), pud)); o.rough = mix(o.rough, 0.02, pud); o.alb = mix(o.alb, o.alb * 0.4, pud); o.metal = mix(o.metal, 0.0, pud);
  }
  return o;
}
fn terrain_albedo(wp: vec3<f32>, n: vec3<f32>, vc: vec3<f32>) -> vec3<f32> {
  let slope = 1.0 - n.y; let h = wp.y; let wl = select(-1e9, u.env.y, u.env.y > -1e8);
  let sand = vec3<f32>(0.50, 0.42, 0.30); let rock = vec3<f32>(0.20, 0.185, 0.17); let grass = vec3<f32>(0.10, 0.16, 0.045);
  let nz = vnoise(wp.xz * 0.08) * 0.6 + vnoise(wp.xz * 0.9) * 0.4;
  let rockW = smoothstep(0.30, 0.48, slope + (nz - 0.5) * 0.15); var grassW = smoothstep(wl + 1.0, wl + 2.6, h) * (1.0 - smoothstep(0.18, 0.34, slope)); grassW *= (1.0 - rockW);
  var c = mix(mix(sand, grass, grassW), rock, rockW) * (0.8 + nz * 0.4);
  return mix(c, vc, select(0.0, 0.6, dot(vc, vc) < 2.9));   // use the mesh's own vertex colour when it has one
}

// ---------- meshes ----------
// linear blend skinning: palette[base + joint] already includes the bind matrices, so the result is in the mesh's own space
fn skin_mat(base: f32, j: vec4<f32>, w: vec4<f32>) -> mat4x4<f32> {
  let b = u32(base);
  return palette[b + u32(j.x)] * w.x + palette[b + u32(j.y)] * w.y + palette[b + u32(j.z)] * w.z + palette[b + u32(j.w)] * w.w;
}
struct MV { @builtin(position) pos: vec4<f32>, @location(0) wp: vec3<f32>, @location(1) n: vec3<f32>, @location(2) vc: vec4<f32>, @location(3) col: vec4<f32>, @location(4) mat: vec4<f32>, @location(5) uv: vec2<f32>, @location(6) @interpolate(flat) t0: vec4<f32>, @location(7) @interpolate(flat) t1: vec4<f32> }
fn cam_clip(wp: vec3<f32>) -> vec4<f32> {
  var c = u.proj * (u.view * vec4<f32>(wp, 1.0));
  if (u.misc.y < 0.5) { c.z = u.sun_col.w; } else { c.z = (1.0 - (c.z / c.w * 0.5 + 0.5)) * c.w; }   // reversed infinite Z: depth = near / w
  return c;
}
@vertex fn vs_mesh(@location(0) p: vec3<f32>, @location(1) n: vec3<f32>, @location(2) vc: vec4<f32>,
  @location(3) m0: vec4<f32>, @location(4) m1: vec4<f32>, @location(5) m2: vec4<f32>, @location(6) m3: vec4<f32>, @location(7) col: vec4<f32>, @location(8) mat: vec4<f32>, @location(9) uv: vec2<f32>, @location(10) t0: vec4<f32>, @location(11) t1: vec4<f32>, @location(12) sj: vec4<f32>, @location(13) sw: vec4<f32>) -> MV {
  let m = mat4x4<f32>(m0, m1, m2, m3); var lp = p; var ln = n;
  if (t1.w >= 0.0 && dot(sw, vec4<f32>(1.0)) > 0.0) { let sm = skin_mat(t1.w, sj, sw); lp = (sm * vec4<f32>(p, 1.0)).xyz; ln = (sm * vec4<f32>(n, 0.0)).xyz; }
  let w = m * vec4<f32>(lp, 1.0);
  var o: MV; o.pos = cam_clip(w.xyz); o.wp = w.xyz; o.n = normalize((m * vec4<f32>(ln, 0.0)).xyz); o.vc = vc; o.col = col; o.mat = mat; o.uv = uv; o.t0 = t0; o.t1 = t1; return o;
}
// world-space box projection used by the world materials (same face choice as flmaterials.js): which axis pair of the position becomes the uv
fn box_axis(gn: vec3<f32>) -> i32 { let an = abs(gn); if (an.y > 0.5) { return 2; } if (an.x > 0.5) { return 1; } return 0; }
fn box_uv(p: vec3<f32>, axis: i32) -> vec2<f32> { if (axis == 2) { return p.xz; } if (axis == 1) { return p.zy; } return p.xy; }
fn surface(v: MV, ff: bool) -> vec4<f32> {
  var n = normalize(v.n); if (!ff) { n = -n; }
  let gn = normalize(v.n);
  let kind = v.mat.w; var s: Surf; s.n = n; s.ao = 1.0; s.rough = clamp(v.mat.x, 0.03, 1.0); s.metal = v.mat.y; s.alb = v.col.rgb * v.vc.rgb; s.emis = v.col.rgb * v.mat.z;
  // derivatives are taken here, in uniform control flow, and handed to the gradient samplers below
  let dpx = dpdx(v.wp); let dpy = dpdy(v.wp);
  let duvx = dpdx(v.uv); let duvy = dpdy(v.uv); var uv = v.uv; var gx = duvx; var gy = duvy;
  let tile = v.t0.x; var axis = 3; var puv = vec2<f32>(0.0);
  if (tile > 0.0) {
    axis = box_axis(gn); let sc = vec2<f32>(1.0, v.t0.y) / tile;
    puv = box_uv(v.wp, axis) / tile; uv = box_uv(v.wp, axis) * sc; gx = box_uv(dpx, axis) * sc; gy = box_uv(dpy, axis) * sc;
  }
  if (kind > 0.5 && kind < 1.5) { s.alb = terrain_albedo(v.wp, n, v.vc.rgb); s.rough = 0.9; }
  // streamed-world buildings (kind 2): vertex-coloured walls get a procedural window grid like the three.js tile material; vc.w carries the footprint's base height
  if (kind > 1.5 && kind < 3.5 && abs(gn.y) < 0.35) {
    let base = v.vc.w; s.alb = s.alb * mix(0.7, 1.0, smoothstep(0.0, 9.0, v.wp.y - base));
    let t = normalize(vec2<f32>(-gn.z, gn.x)); let cu = dot(v.wp.xz, t) / 3.1; let cv = (v.wp.y - base) / 3.3; let fu = fract(cu); let fv = fract(cv); let row = floor(cv); let colm = floor(cu);
    let ground = step(row, 0.5);
    let win = step(0.2, fu) * step(fu, 0.8) * step(0.3, fv) * step(fv, 0.82);
    let h = fract(sin(dot(vec2<f32>(colm, row) + floor(base), vec2<f32>(12.9898, 78.233))) * 43758.5453);
    let door = ground * step(0.72, h) * step(0.22, fu) * step(fu, 0.78) * step(fv, 0.8);
    var m = max(win * (1.0 - ground * 0.5), door);
    m = mix(m, 0.31, smoothstep(0.1, 0.4, max(length(dpx), length(dpy)) / 3.1));   // far away the grid would shimmer: fade to its average coverage
    let night = 1.0 - smoothstep(-0.14, 0.04, normalize(u.sky_sun.xyz).y);
    s.alb = mix(s.alb, vec3<f32>(0.13, 0.17, 0.21), m * 0.9); s.rough = mix(s.rough, 0.1, m * 0.8);
    s.emis = s.emis + vec3<f32>(1.0, 0.78, 0.45) * 1.7 * m * step(0.55, h) * night;
  }
  if (kind >= 3.5) { let tx = textureSampleGrad(atlas, tex_smp, uv, max(i32(kind - 3.5), 0), gx, gy); s.alb = v.col.rgb * v.vc.rgb * tx.rgb; s.emis = tx.rgb * v.col.rgb * v.mat.z; }
  var hgt = 0.5;
  // packed detail set (concrete, plaster, brick, asphalt): R albedo luminance, G roughness, B height -> grain, roughness variation and relief
  if (v.t0.z > 0.0) {
    let pl = i32(v.t0.w); let d = textureSampleGrad(data_atlas, tex_smp, uv, pl, gx, gy);
    let mac = 0.82 + 0.36 * vnoise(puv * 0.11) * 0.6 + 0.36 * vnoise(puv * 0.037 + 7.0) * 0.4;
    s.alb = v.col.rgb * v.vc.rgb * pow(d.r, 2.2) * 1.64 * mac; s.rough = clamp(s.rough + (d.g - 0.8) * 0.55, 0.05, 1.0); hgt = d.b;
    let e = 1.0 / 512.0;
    let hu = textureSampleGrad(data_atlas, tex_smp, uv + vec2<f32>(e, 0.0), pl, gx, gy).b - textureSampleGrad(data_atlas, tex_smp, uv - vec2<f32>(e, 0.0), pl, gx, gy).b;
    let hv = textureSampleGrad(data_atlas, tex_smp, uv + vec2<f32>(0.0, e), pl, gx, gy).b - textureSampleGrad(data_atlas, tex_smp, uv - vec2<f32>(0.0, e), pl, gx, gy).b;
    var tu = vec3<f32>(1.0, 0.0, 0.0); var tv = vec3<f32>(0.0, 1.0, 0.0);
    if (axis == 2) { tv = vec3<f32>(0.0, 0.0, 1.0); } else if (axis == 1) { tu = vec3<f32>(0.0, 0.0, 1.0); }
    s.n = normalize(s.n - v.t0.z * (hu * tu + hv * tv));
  }
  // tangent-space normal map: the tangent frame comes from the projection axis, or from screen-space derivatives of the mesh uv
  if (v.t1.x >= 0.0) {
    let nm = textureSampleGrad(data_atlas, tex_smp, uv, i32(v.t1.x), gx, gy).xyz * 2.0 - 1.0; let tn = vec3<f32>(nm.x, -nm.y, nm.z);   // green flipped: uv are top-left origin
    var T = vec3<f32>(1.0, 0.0, 0.0); var B = vec3<f32>(0.0, 1.0, 0.0);
    if (axis == 3) {
      let dp2perp = cross(dpy, gn); let dp1perp = cross(gn, dpx);
      T = dp2perp * duvx.x + dp1perp * duvy.x; B = dp2perp * duvx.y + dp1perp * duvy.y; let im = inverseSqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); T = T * im; B = B * im;
    } else if (axis == 2) { B = vec3<f32>(0.0, 0.0, 1.0); } else if (axis == 1) { T = vec3<f32>(0.0, 0.0, 1.0); }
    let mn = normalize(T * tn.x + B * tn.y + n * tn.z); s.n = normalize(mix(s.n, mn, 1.0));
  }
  if (v.t1.y >= 0.0) { let o = textureSampleGrad(data_atlas, tex_smp, uv, i32(v.t1.y), gx, gy); s.ao = mix(1.0, o.r, 0.9); s.rough = clamp(s.rough * o.g, 0.03, 1.0); s.metal = clamp(s.metal * o.b, 0.0, 1.0); }
  if (v.t1.z >= 0.0) { s.emis = textureSampleGrad(atlas, tex_smp, uv, i32(v.t1.z), gx, gy).rgb * v.mat.z; }
  s = wet(s, v.wp, n, hgt, max(length(dpx), length(dpy)));
  return vec4<f32>(apply_fog(shade(v.wp, s, v.pos.xy), v.wp), v.col.a);
}
@fragment fn fs_mesh(v: MV, @builtin(front_facing) ff: bool) -> @location(0) vec4<f32> { return vec4<f32>(surface(v, ff).rgb, 1.0); }
// glass: the lit colour (including its sky reflection) blended by the surface's opacity, raised toward 1 at grazing angles (Fresnel) so reflections read on shopfronts and car windows
@fragment fn fs_glass(v: MV, @builtin(front_facing) ff: bool) -> @location(0) vec4<f32> {
  let c = surface(v, ff); let vd = normalize(u.cam.xyz - v.wp); let fr = 0.04 + 0.96 * pow(1.0 - clamp(abs(dot(normalize(v.n), vd)), 0.0, 1.0), 5.0);
  return vec4<f32>(c.rgb, clamp(c.a + (1.0 - c.a) * fr, 0.0, 1.0));
}
@vertex fn vs_shadow(@location(0) p: vec3<f32>, @location(3) m0: vec4<f32>, @location(4) m1: vec4<f32>, @location(5) m2: vec4<f32>, @location(6) m3: vec4<f32>, @location(11) t1: vec4<f32>, @location(12) sj: vec4<f32>, @location(13) sw: vec4<f32>) -> @builtin(position) vec4<f32> {
  let m = mat4x4<f32>(m0, m1, m2, m3); var lp = p;
  if (t1.w >= 0.0 && dot(sw, vec4<f32>(1.0)) > 0.0) { lp = (skin_mat(t1.w, sj, sw) * vec4<f32>(p, 1.0)).xyz; }
  return u.lvp[0] * (m * vec4<f32>(lp, 1.0));
}

// ---------- water ----------
struct WV { @builtin(position) pos: vec4<f32>, @location(0) wp: vec3<f32> }
@vertex fn vs_water(@builtin(vertex_index) vi: u32) -> WV {
  var q = array<vec2<f32>, 6>(vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0));
  let wp = vec3<f32>(u.cam.x + q[vi].x * 20000.0, u.env.y, u.cam.z + q[vi].y * 20000.0); var o: WV; o.pos = cam_clip(wp); o.wp = wp; return o;
}
fn wave_n(p: vec2<f32>, t: f32) -> vec3<f32> {
  var g = vec2<f32>(0.0); var a = 0.5; var f = 0.35; var dir = vec2<f32>(0.8, 0.6);
  for (var i = 0; i < 6; i++) { let ph = dot(dir, p) * f + t * sqrt(9.8 * f) ; g += dir * cos(ph) * a * f; dir = vec2<f32>(dir.x * 0.8 - dir.y * 0.6, dir.x * 0.6 + dir.y * 0.8); a *= 0.55; f *= 1.9; }
  return normalize(vec3<f32>(-g.x * 0.12, 1.0, -g.y * 0.12));
}
@fragment fn fs_water(v: WV) -> @location(0) vec4<f32> {
  let dist = length(v.wp - u.cam.xyz); var n = wave_n(v.wp.xz, u.cam.w); n = normalize(mix(n, vec3<f32>(0.0, 1.0, 0.0), clamp(dist / 250.0, 0.0, 0.92)));
  var s: Surf; s.n = n; s.alb = vec3<f32>(0.01, 0.035, 0.045); s.rough = 0.04; s.metal = 0.0; s.emis = vec3<f32>(0.0);
  let vdir = normalize(u.cam.xyz - v.wp); let fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, vdir), 0.0), 5.0);
  let refl = sky(normalize(reflect(-vdir, n) * vec3<f32>(1.0, 1.0, 1.0) + vec3<f32>(0.0, 0.02, 0.0)));
  let body = s.alb * (sky(vec3<f32>(0.0, 1.0, 0.0)) * 2.0 + u.sun_col.rgb * u.sun.w * max(u.sun.y, 0.0) * 0.2);
  let l = normalize(u.sun.xyz); let h = normalize(vdir + l); let spec = d_ggx(max(dot(n, h), 0.0), 0.02) * 0.25 * u.sun_col.rgb * u.sun.w * shadow(v.wp, n) * fr;
  var c = mix(body, refl, fr) + spec;
  let nlc = min(i32(u.misc.x), 64);
  for (var i = 0; i < nlc; i++) { let L = lights[i]; let dv = L.pos_range.xyz - v.wp; let d2 = dot(dv, dv); if (d2 > L.pos_range.w * L.pos_range.w * 4.0) { continue; } let ld = dv * inverseSqrt(d2); let hh = normalize(vdir + ld); c += d_ggx(max(dot(n, hh), 0.0), 0.05) * 0.1 * L.col.rgb / max(d2, 1.0) * 20.0; }
  return vec4<f32>(apply_fog(c, v.wp), 1.0);
}

