//! n0ise offline renderer.
//!
//! A small, dependency-free progressive path tracer for the 3D page's "Render" button.
//! - triangles in a binned-SAH BVH, iterative traversal
//! - metal / rough / emissive / glass materials, smooth normals
//! - procedural sky, a sun with a soft disc (next-event estimation) and point lights
//! - thin-lens depth of field, Russian roulette, firefly clamp
//! - an edge-aware a-trous denoiser guided by normal, albedo and depth
//! - ACES filmic tone mapping with exposure
//!
//! The scene arrives as flat typed arrays so JavaScript copies each buffer once.

use std::f32::consts::PI;
use wasm_bindgen::prelude::*;

#[derive(Clone, Copy, Default, Debug)]
struct V {
    x: f32,
    y: f32,
    z: f32,
}
const fn v(x: f32, y: f32, z: f32) -> V {
    V { x, y, z }
}
impl V {
    fn dot(self, o: V) -> f32 {
        self.x * o.x + self.y * o.y + self.z * o.z
    }
    fn cross(self, o: V) -> V {
        v(
            self.y * o.z - self.z * o.y,
            self.z * o.x - self.x * o.z,
            self.x * o.y - self.y * o.x,
        )
    }
    fn len(self) -> f32 {
        self.dot(self).sqrt()
    }
    fn norm(self) -> V {
        let l = self.len();
        if l > 1e-20 {
            self * (1.0 / l)
        } else {
            v(0.0, 1.0, 0.0)
        }
    }
    fn mul(self, o: V) -> V {
        v(self.x * o.x, self.y * o.y, self.z * o.z)
    }
    fn lum(self) -> f32 {
        0.2126 * self.x + 0.7152 * self.y + 0.0722 * self.z
    }
    fn max_c(self) -> f32 {
        self.x.max(self.y).max(self.z)
    }
    fn axis(self, a: usize) -> f32 {
        match a {
            0 => self.x,
            1 => self.y,
            _ => self.z,
        }
    }
}
impl std::ops::Add for V {
    type Output = V;
    fn add(self, o: V) -> V {
        v(self.x + o.x, self.y + o.y, self.z + o.z)
    }
}
impl std::ops::Sub for V {
    type Output = V;
    fn sub(self, o: V) -> V {
        v(self.x - o.x, self.y - o.y, self.z - o.z)
    }
}
impl std::ops::Mul<f32> for V {
    type Output = V;
    fn mul(self, k: f32) -> V {
        v(self.x * k, self.y * k, self.z * k)
    }
}
impl std::ops::Neg for V {
    type Output = V;
    fn neg(self) -> V {
        v(-self.x, -self.y, -self.z)
    }
}

/// xorshift128+ style generator, one per pixel and pass.
struct Rng(u64);
impl Rng {
    fn new(seed: u64) -> Rng {
        let mut r = Rng(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ 0xD1B5_4A32_D192_ED03);
        for _ in 0..4 {
            r.next();
        }
        r
    }
    fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(0x2545_F491_4F6C_DD1D)
    }
    fn f(&mut self) -> f32 {
        ((self.next() >> 40) as f32) / 16_777_216.0
    }
}

#[derive(Clone, Copy)]
struct Mat {
    albedo: V,
    metal: f32,
    rough: f32,
    emit: V,
    trans: f32,
    coat: f32,
    ior: f32,
}

#[derive(Clone, Copy)]
struct Node {
    lo: V,
    hi: V,
    /// leaf: first triangle slot; inner: index of the right child (left child is next)
    a: u32,
    /// leaf: triangle count (> 0); inner: 0
    n: u32,
    axis: u8,
}

struct Hit {
    t: f32,
    u: f32,
    w: f32,
    tri: usize,
}

fn aabb_hit(lo: V, hi: V, o: V, inv: V, tmax: f32) -> bool {
    let t1x = (lo.x - o.x) * inv.x;
    let t2x = (hi.x - o.x) * inv.x;
    let t1y = (lo.y - o.y) * inv.y;
    let t2y = (hi.y - o.y) * inv.y;
    let t1z = (lo.z - o.z) * inv.z;
    let t2z = (hi.z - o.z) * inv.z;
    let tn = t1x.min(t2x).max(t1y.min(t2y)).max(t1z.min(t2z)).max(0.0);
    let tf = t1x.max(t2x).min(t1y.max(t2y)).min(t1z.max(t2z)).min(tmax);
    tn <= tf
}

#[wasm_bindgen]
pub struct Tracer {
    w: usize,
    h: usize,
    // geometry, reordered by the BVH build
    p: Vec<V>,    // 3 per triangle
    n: Vec<V>,    // 3 per triangle
    tm: Vec<u32>, // material per triangle
    tc: Vec<V>,   // albedo tint per triangle corner (procedural material or texture, sampled in JS)
    mats: Vec<Mat>,
    nodes: Vec<Node>,
    // environment
    horizon: V,
    zenith: V,
    ground: V,
    env_k: f32,
    sun_dir: V,
    sun_col: V,
    sun_cos: f32,
    lights: Vec<Light>,
    // camera
    cam_pos: V,
    cam_r: V,
    cam_u: V,
    cam_f: V,
    tan_half: f32,
    aperture: f32,
    focus: f32,
    // accumulation
    acc: Vec<V>,
    alb: Vec<V>,
    nrm: Vec<V>,
    dep: Vec<f32>,
    spp: u32,
    max_bounces: u32,
}

#[wasm_bindgen]
impl Tracer {
    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> Tracer {
        let w = width.max(1) as usize;
        let h = height.max(1) as usize;
        let mut t = Tracer {
            w,
            h,
            p: vec![],
            n: vec![],
            tm: vec![],
            tc: vec![],
            mats: vec![Mat {
                albedo: v(0.8, 0.8, 0.8),
                metal: 0.0,
                rough: 0.6,
                emit: v(0.0, 0.0, 0.0),
                trans: 0.0,
                coat: 0.0,
                ior: 1.5,
            }],
            nodes: vec![],
            horizon: v(0.75, 0.78, 0.82),
            zenith: v(0.25, 0.4, 0.7),
            ground: v(0.12, 0.12, 0.12),
            env_k: 1.0,
            sun_dir: v(0.4, 0.8, 0.3).norm(),
            sun_col: v(0.0, 0.0, 0.0),
            sun_cos: (0.5f32.to_radians()).cos(),
            lights: vec![],
            cam_pos: v(0.0, 1.0, 4.0),
            cam_r: v(1.0, 0.0, 0.0),
            cam_u: v(0.0, 1.0, 0.0),
            cam_f: v(0.0, 0.0, -1.0),
            tan_half: (20.0f32).to_radians().tan(),
            aperture: 0.0,
            focus: 4.0,
            acc: vec![v(0.0, 0.0, 0.0); w * h],
            alb: vec![v(0.0, 0.0, 0.0); w * h],
            nrm: vec![v(0.0, 0.0, 0.0); w * h],
            dep: vec![0.0; w * h],
            spp: 0,
            max_bounces: 6,
        };
        t.rebuild();
        t
    }

    /// `pos` and `nrm` hold 9 floats per triangle (three vertices, xyz). `tri_mat` has one index per triangle.
    /// `mats` has 12 floats per material: albedo rgb, metallic, roughness, emissive rgb, transmission, clearcoat, ior, (spare).
    pub fn set_scene(
        &mut self,
        pos: &[f32],
        nrm: &[f32],
        tri_mat: &[u32],
        mats: &[f32],
        tri_col: &[f32],
    ) {
        let nt = pos.len() / 9;
        let mut tp = Vec::with_capacity(nt * 3);
        let mut tn = Vec::with_capacity(nt * 3);
        for i in 0..nt {
            for k in 0..3 {
                let o = i * 9 + k * 3;
                tp.push(v(pos[o], pos[o + 1], pos[o + 2]));
                if nrm.len() >= (i + 1) * 9 {
                    tn.push(v(nrm[o], nrm[o + 1], nrm[o + 2]).norm());
                } else {
                    tn.push(v(0.0, 0.0, 0.0));
                }
            }
            // flat normals where none were supplied
            if tn[i * 3].len() < 0.5 {
                let f = (tp[i * 3 + 1] - tp[i * 3])
                    .cross(tp[i * 3 + 2] - tp[i * 3])
                    .norm();
                tn[i * 3] = f;
                tn[i * 3 + 1] = f;
                tn[i * 3 + 2] = f;
            }
        }
        self.mats = (0..mats.len() / 12)
            .map(|i| &mats[i * 12..i * 12 + 12])
            .map(|m| Mat {
                albedo: v(m[0], m[1], m[2]),
                metal: m[3].clamp(0.0, 1.0),
                rough: m[4].clamp(0.02, 1.0),
                emit: v(m[5], m[6], m[7]),
                trans: m[8].clamp(0.0, 1.0),
                coat: m[9].clamp(0.0, 1.0),
                ior: m[10].clamp(1.0, 2.8),
            })
            .collect();
        if self.mats.is_empty() {
            self.mats.push(Mat {
                albedo: v(0.8, 0.8, 0.8),
                metal: 0.0,
                rough: 0.6,
                emit: v(0.0, 0.0, 0.0),
                trans: 0.0,
                coat: 0.0,
                ior: 1.5,
            });
        }
        let nm = self.mats.len() as u32;
        self.tm = (0..nt)
            .map(|i| tri_mat.get(i).copied().unwrap_or(0).min(nm - 1))
            .collect();
        self.tc = if tri_col.len() >= nt * 9 {
            (0..nt * 3)
                .map(|i| v(tri_col[i * 3], tri_col[i * 3 + 1], tri_col[i * 3 + 2]))
                .collect()
        } else {
            vec![]
        };
        self.p = tp;
        self.n = tn;
        self.rebuild();
        self.reset();
    }

    /// horizon rgb, zenith rgb, ground rgb, intensity, sun direction xyz (towards the sun), sun rgb (radiance), sun angular radius in degrees.
    pub fn set_env(&mut self, e: &[f32]) {
        if e.len() < 16 {
            return;
        }
        self.horizon = v(e[0], e[1], e[2]);
        self.zenith = v(e[3], e[4], e[5]);
        self.ground = v(e[6], e[7], e[8]);
        self.env_k = e[9];
        self.sun_dir = v(e[10], e[11], e[12]).norm();
        self.sun_col = v(e[13], e[14], e[15]);
        let rad = if e.len() > 16 { e[16] } else { 1.0 };
        self.sun_cos = rad.clamp(0.05, 30.0).to_radians().cos();
        self.reset();
    }

    /// 12 floats per light: position xyz, radiant intensity rgb, spot axis xyz (pointing away from the
    /// light), cos outer cone, cos inner cone (outer <= -1 means a point light), soft radius.
    pub fn set_lights(&mut self, l: &[f32]) {
        self.lights = (0..(l.len() / 12).min(24))
            .map(|i| &l[i * 12..i * 12 + 12])
            .map(|c| Light {
                pos: v(c[0], c[1], c[2]),
                rad: v(c[3], c[4], c[5]),
                axis: v(c[6], c[7], c[8]).norm(),
                cos_o: c[9],
                cos_i: c[10],
                radius: c[11].max(0.0),
            })
            .collect();
        self.reset();
    }

    /// position xyz, target xyz, up xyz, vertical fov (degrees), aperture radius, focus distance.
    pub fn set_camera(&mut self, c: &[f32]) {
        if c.len() < 12 {
            return;
        }
        self.cam_pos = v(c[0], c[1], c[2]);
        let tgt = v(c[3], c[4], c[5]);
        let up = v(c[6], c[7], c[8]);
        self.cam_f = (tgt - self.cam_pos).norm();
        let mut r = self.cam_f.cross(up);
        if r.len() < 1e-6 {
            r = v(1.0, 0.0, 0.0);
        }
        self.cam_r = r.norm();
        self.cam_u = self.cam_r.cross(self.cam_f).norm();
        self.tan_half = (c[9].clamp(5.0, 150.0).to_radians() * 0.5).tan();
        self.aperture = c.get(10).copied().unwrap_or(0.0).max(0.0);
        let fd = c.get(11).copied().unwrap_or(0.0);
        self.focus = if fd > 0.01 {
            fd
        } else {
            (tgt - self.cam_pos).len()
        };
        self.reset();
    }

    pub fn set_max_bounces(&mut self, n: u32) {
        self.max_bounces = n.clamp(1, 16);
        self.reset();
    }

    pub fn width(&self) -> u32 {
        self.w as u32
    }
    pub fn height(&self) -> u32 {
        self.h as u32
    }
    pub fn samples(&self) -> u32 {
        self.spp
    }
    pub fn triangles(&self) -> u32 {
        (self.p.len() / 3) as u32
    }

    pub fn reset(&mut self) {
        for a in self.acc.iter_mut() {
            *a = v(0.0, 0.0, 0.0);
        }
        for a in self.alb.iter_mut() {
            *a = v(0.0, 0.0, 0.0);
        }
        for a in self.nrm.iter_mut() {
            *a = v(0.0, 0.0, 0.0);
        }
        for a in self.dep.iter_mut() {
            *a = 0.0;
        }
        self.spp = 0;
    }

    /// Adds `passes` samples per pixel.
    pub fn render(&mut self, passes: u32) {
        for _ in 0..passes.max(1) {
            self.pass();
        }
    }

    /// Adds samples to the rows from `y0` up to `y1` only, so a caller can report progress inside one pass.
    /// Call `finish_pass` once every row of the pass has been drawn.
    pub fn render_rows(&mut self, y0: u32, y1: u32) {
        let y1 = (y1 as usize).min(self.h);
        for y in (y0 as usize)..y1 {
            self.row(y, self.spp);
        }
    }
    pub fn finish_pass(&mut self) {
        self.spp += 1;
    }

    /// Like `image`, with a finishing pass: `bloom` (0..1), `vignette` (0..1), `grain` (0..1), `contrast` and `saturation` around 1.
    #[allow(clippy::too_many_arguments)]
    pub fn image_fx(
        &self,
        denoise: bool,
        exposure: f32,
        bloom: f32,
        vignette: f32,
        grain: f32,
        contrast: f32,
        saturation: f32,
    ) -> Vec<u8> {
        let k = if self.spp > 0 {
            1.0 / self.spp as f32
        } else {
            0.0
        };
        let mut col: Vec<V> = self.acc.iter().map(|a| *a * k).collect();
        if denoise && self.spp > 0 {
            self.atrous(&mut col);
        }
        let ex = (2.0f32).powf(exposure);
        for c in col.iter_mut() {
            *c = *c * ex;
        }
        if bloom > 0.0 {
            self.add_bloom(&mut col, bloom);
        }
        let (w, h) = (self.w, self.h);
        let mut out = Vec::with_capacity(w * h * 4);
        for y in 0..h {
            for x in 0..w {
                let mut c = col[y * w + x];
                if vignette > 0.0 {
                    let dx = (x as f32 / w as f32 - 0.5) * 2.0;
                    let dy = (y as f32 / h as f32 - 0.5) * 2.0;
                    let r2 = (dx * dx + dy * dy) * 0.5;
                    c = c * (1.0 - vignette * r2 * r2.min(1.0));
                }
                let mut m = aces(c);
                let l = m.lum();
                m = v(l, l, l) + (m - v(l, l, l)) * saturation;
                m = v(
                    (m.x - 0.5) * contrast + 0.5,
                    (m.y - 0.5) * contrast + 0.5,
                    (m.z - 0.5) * contrast + 0.5,
                );
                if grain > 0.0 {
                    let mut r = Rng::new((y * w + x) as u64 + 77);
                    let g = (r.f() - 0.5) * grain * 0.12;
                    m = v(m.x + g, m.y + g, m.z + g);
                }
                out.push(to_srgb(m.x));
                out.push(to_srgb(m.y));
                out.push(to_srgb(m.z));
                out.push(255);
            }
        }
        out
    }

    /// Raw accumulation for rows `y0..y1` (10 floats per pixel), so several workers can each draw a share and one of them finish the picture.
    pub fn band_data(&self, y0: u32, y1: u32) -> Vec<f32> {
        let (y0, y1) = (y0 as usize, (y1 as usize).min(self.h));
        let mut out = Vec::with_capacity((y1 - y0) * self.w * 10);
        for i in y0 * self.w..y1 * self.w {
            let (a, b, n) = (self.acc[i], self.alb[i], self.nrm[i]);
            out.extend_from_slice(&[a.x, a.y, a.z, b.x, b.y, b.z, n.x, n.y, n.z, self.dep[i]]);
        }
        out
    }

    /// Adds raw rows from `band_data` taken at `samples` passes; call once per band, then `set_samples`.
    pub fn put_band(&mut self, y0: u32, data: &[f32]) {
        let start = y0 as usize * self.w;
        for (k, px) in data.chunks(10).enumerate() {
            let i = start + k;
            if px.len() < 10 || i >= self.acc.len() {
                break;
            }
            self.acc[i] = v(px[0], px[1], px[2]);
            self.alb[i] = v(px[3], px[4], px[5]);
            self.nrm[i] = v(px[6], px[7], px[8]);
            self.dep[i] = px[9];
        }
    }

    pub fn set_samples(&mut self, n: u32) {
        self.spp = n;
    }

    /// Low-detail preview (no denoise) of rows `y0..y1`, as RGBA, for the live view while a render runs.
    pub fn preview_rows(&self, y0: u32, y1: u32, exposure: f32) -> Vec<u8> {
        let (y0, y1) = (y0 as usize, (y1 as usize).min(self.h));
        let k = if self.spp > 0 {
            1.0 / self.spp as f32
        } else {
            0.0
        };
        let ex = (2.0f32).powf(exposure) * k;
        let mut out = Vec::with_capacity((y1 - y0) * self.w * 4);
        for i in y0 * self.w..y1 * self.w {
            let m = aces(self.acc[i] * ex);
            out.extend_from_slice(&[to_srgb(m.x), to_srgb(m.y), to_srgb(m.z), 255]);
        }
        out
    }

    /// 8-bit RGBA, tone mapped. `denoise` smooths with an edge-aware filter; `exposure` is in stops.
    pub fn image(&self, denoise: bool, exposure: f32) -> Vec<u8> {
        let k = if self.spp > 0 {
            1.0 / self.spp as f32
        } else {
            0.0
        };
        let mut col: Vec<V> = self.acc.iter().map(|a| *a * k).collect();
        if denoise && self.spp > 0 {
            self.atrous(&mut col);
        }
        let ex = (2.0f32).powf(exposure);
        let mut out = Vec::with_capacity(self.w * self.h * 4);
        for c in col {
            let m = aces(c * ex);
            out.push(to_srgb(m.x));
            out.push(to_srgb(m.y));
            out.push(to_srgb(m.z));
            out.push(255);
        }
        out
    }
}

impl Tracer {
    /// Soft glow: bright pixels are blurred at a quarter of the size, in several widths, and added back.
    fn add_bloom(&self, col: &mut [V], amount: f32) {
        let (w, h) = (self.w, self.h);
        let (qw, qh) = ((w / 4).max(1), (h / 4).max(1));
        let mut small = vec![v(0.0, 0.0, 0.0); qw * qh];
        for y in 0..qh {
            for x in 0..qw {
                let mut s = v(0.0, 0.0, 0.0);
                for dy in 0..4 {
                    for dx in 0..4 {
                        let (sx, sy) = ((x * 4 + dx).min(w - 1), (y * 4 + dy).min(h - 1));
                        let c = col[sy * w + sx];
                        let b = (c.lum() - 0.9).max(0.0);
                        let l = c.lum().max(1e-4);
                        s = s + c * (b / l).min(8.0);
                    }
                }
                small[y * qw + x] = s * (1.0 / 16.0);
            }
        }
        let mut glow = vec![v(0.0, 0.0, 0.0); qw * qh];
        let mut a = small.clone();
        for (level, radius) in [2usize, 5, 11].iter().enumerate() {
            let mut tmp = vec![v(0.0, 0.0, 0.0); qw * qh];
            let mut out = vec![v(0.0, 0.0, 0.0); qw * qh];
            let r = *radius as i32;
            let norm = 1.0 / (2 * r + 1) as f32;
            for y in 0..qh {
                for x in 0..qw as i32 {
                    let mut s = v(0.0, 0.0, 0.0);
                    for d in -r..=r {
                        s = s + a[y * qw + (x + d).clamp(0, qw as i32 - 1) as usize];
                    }
                    tmp[y * qw + x as usize] = s * norm;
                }
            }
            for y in 0..qh as i32 {
                for x in 0..qw {
                    let mut s = v(0.0, 0.0, 0.0);
                    for d in -r..=r {
                        s = s + tmp[(y + d).clamp(0, qh as i32 - 1) as usize * qw + x];
                    }
                    out[y as usize * qw + x] = s * norm;
                }
            }
            let wgt = [0.5, 0.35, 0.25][level];
            for i in 0..glow.len() {
                glow[i] = glow[i] + out[i] * wgt;
            }
            a = out;
        }
        for y in 0..h {
            for x in 0..w {
                let fx = (x as f32 / 4.0).min(qw as f32 - 1.0);
                let fy = (y as f32 / 4.0).min(qh as f32 - 1.0);
                col[y * w + x] =
                    col[y * w + x] + glow[fy as usize * qw + fx as usize] * (amount * 1.6);
            }
        }
    }
}

fn aces(c: V) -> V {
    let f = |x: f32| ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)).clamp(0.0, 1.0);
    v(f(c.x.max(0.0)), f(c.y.max(0.0)), f(c.z.max(0.0)))
}
fn to_srgb(x: f32) -> u8 {
    let s = if x <= 0.003_130_8 {
        x * 12.92
    } else {
        1.055 * x.powf(1.0 / 2.4) - 0.055
    };
    (s.clamp(0.0, 1.0) * 255.0 + 0.5) as u8
}

impl Tracer {
    fn pass(&mut self) {
        for y in 0..self.h {
            self.row(y, self.spp);
        }
        self.spp += 1;
    }

    fn row(&mut self, y: usize, pass: u32) {
        for x in 0..self.w {
            let i = y * self.w + x;
            let mut rng = Rng::new(
                ((pass as u64) << 40) ^ ((i as u64).wrapping_mul(0x1000_0000_01B3)) ^ 0x51,
            );
            let jx = rng.f();
            let jy = rng.f();
            let sx = ((x as f32 + jx) / self.w as f32) * 2.0 - 1.0;
            let sy = 1.0 - ((y as f32 + jy) / self.h as f32) * 2.0;
            let aspect = self.w as f32 / self.h as f32;
            let dir_cam = self.cam_r * (sx * self.tan_half * aspect)
                + self.cam_u * (sy * self.tan_half)
                + self.cam_f;
            let mut origin = self.cam_pos;
            let mut dir = dir_cam.norm();
            if self.aperture > 0.0 {
                let focus_pt = origin + dir * (self.focus / dir.dot(self.cam_f).max(0.1));
                let (dx, dy) = disc(&mut rng);
                origin =
                    origin + self.cam_r * (dx * self.aperture) + self.cam_u * (dy * self.aperture);
                dir = (focus_pt - origin).norm();
            }
            let (c, a, n, d) = self.radiance(origin, dir, &mut rng);
            let c = clamp_fire(c, 24.0);
            self.acc[i] = self.acc[i] + c;
            self.alb[i] = self.alb[i] + a;
            self.nrm[i] = self.nrm[i] + n;
            self.dep[i] += d;
        }
    }

    fn sky(&self, d: V) -> V {
        let t = d.y;
        let c = if t >= 0.0 {
            let k = t.powf(0.6);
            self.horizon * (1.0 - k) + self.zenith * k
        } else {
            let k = (-t * 3.0).min(1.0);
            self.horizon * (1.0 - k) + self.ground * k
        };
        c * self.env_k
    }

    fn radiance(&self, mut o: V, mut d: V, rng: &mut Rng) -> (V, V, V, f32) {
        let mut thr = v(1.0, 1.0, 1.0);
        let mut col = v(0.0, 0.0, 0.0);
        let mut g_alb = v(0.0, 0.0, 0.0);
        let mut g_n = v(0.0, 0.0, 0.0);
        let mut g_d = 0.0;
        let mut first = true;
        let mut inside = false;
        for bounce in 0..self.max_bounces {
            let Some(hit) = self.intersect(o, d, f32::MAX) else {
                let mut s = self.sky(d);
                if first && self.sun_col.max_c() > 0.0 && d.dot(self.sun_dir) > self.sun_cos {
                    s = s + self.sun_col; // the visible sun disc
                }
                col = col + thr.mul(s);
                if first {
                    g_alb = s.min1();
                    g_d = 1e4;
                }
                break;
            };
            let tri = hit.tri;
            let mut m = self.mats[self.tm[tri] as usize];
            if !self.tc.is_empty() {
                let w0 = 1.0 - hit.u - hit.w;
                let tint = self.tc[tri * 3] * w0
                    + self.tc[tri * 3 + 1] * hit.u
                    + self.tc[tri * 3 + 2] * hit.w;
                m.albedo = m.albedo.mul(tint);
            }
            let p = o + d * hit.t;
            let w0 = 1.0 - hit.u - hit.w;
            let mut n =
                (self.n[tri * 3] * w0 + self.n[tri * 3 + 1] * hit.u + self.n[tri * 3 + 2] * hit.w)
                    .norm();
            let gn = (self.p[tri * 3 + 1] - self.p[tri * 3])
                .cross(self.p[tri * 3 + 2] - self.p[tri * 3])
                .norm();
            let front = d.dot(gn) < 0.0;
            if d.dot(n) > 0.0 {
                n = -n;
            }
            let ng = if front { gn } else { -gn };
            if first {
                g_alb = m.albedo;
                g_n = n;
                g_d = hit.t;
                first = false;
            }
            if m.emit.max_c() > 0.0 {
                col = col + thr.mul(m.emit);
            }
            let eps = 1e-3 * (1.0 + hit.t * 0.01);
            // Glass picks a visible microfacet for rough transmission; smooth glass keeps the
            // original single-interface path. A wrong-side shading sample falls back to the
            // geometric interface so roughness cannot flip the medium or start a ray inside a face.
            if m.trans > 0.0 && rng.f() < m.trans {
                let eta = if inside { m.ior } else { 1.0 / m.ior };
                let (nd, crossed) = dielectric_direction(d, n, ng, m.rough, eta, m.ior, rng);
                if crossed {
                    inside = !inside;
                }
                o = p + if crossed { -ng * eps } else { ng * eps };
                d = nd;
                if inside {
                    thr = thr.mul(v(
                        m.albedo.x.max(0.3).powf(0.5),
                        m.albedo.y.max(0.3).powf(0.5),
                        m.albedo.z.max(0.3).powf(0.5),
                    ));
                }
                continue;
            }
            // direct light (diffuse part only; the specular lobe is found by sampling)
            let diff_w = m.albedo * (1.0 - m.metal);
            if diff_w.max_c() > 0.0 {
                let po = p + ng * eps;
                if self.sun_col.max_c() > 0.0 {
                    let (sx, sy) = disc(rng);
                    let sr =
                        (1.0 - self.sun_cos * self.sun_cos).max(0.0).sqrt() / self.sun_cos.max(0.2);
                    let (t1, t2) = basis(self.sun_dir);
                    let l = (self.sun_dir + t1 * (sx * sr) + t2 * (sy * sr)).norm();
                    let nl = n.dot(l);
                    if nl > 0.0 && self.intersect(po, l, f32::MAX).is_none() {
                        col = col + thr.mul(diff_w).mul(self.sun_col) * (nl / PI);
                    }
                }
                for lt in self.lights.iter() {
                    let mut lp = lt.pos;
                    if lt.radius > 0.0 {
                        // a soft light: pick a point on a disc facing the shading point
                        let (jx, jy) = disc(rng);
                        let dir0 = (lt.pos - po).norm();
                        let (t1, t2) = basis(dir0);
                        lp = lp + t1 * (jx * lt.radius) + t2 * (jy * lt.radius);
                    }
                    let to = lp - po;
                    let dist2 = to.dot(to).max(1e-4);
                    let dist = dist2.sqrt();
                    let l = to * (1.0 / dist);
                    let nl = n.dot(l);
                    let mut cone = 1.0;
                    if lt.cos_o > -1.0 {
                        let c = (-l).dot(lt.axis);
                        let t = ((c - lt.cos_o) / (lt.cos_i - lt.cos_o).max(1e-4)).clamp(0.0, 1.0);
                        cone = t * t * (3.0 - 2.0 * t);
                    }
                    if nl > 0.0 && cone > 0.0 && self.intersect(po, l, dist - 2.0 * eps).is_none() {
                        col = col + thr.mul(diff_w).mul(lt.rad) * (cone * nl / (PI * dist2));
                    }
                }
            }
            // choose a lobe
            let f0 = v(0.04, 0.04, 0.04) * (1.0 - m.metal) + m.albedo * m.metal;
            let cosv = (-d).dot(n).clamp(0.0, 1.0);
            let fres = f0 + (v(1.0, 1.0, 1.0) - f0) * (1.0 - cosv).powi(5);
            let ps = fres.lum().clamp(0.04, 0.96);
            let po = p + ng * eps;
            let fc = 0.04 + 0.96 * (1.0 - cosv).powi(5);
            let pc = m.coat * fc;
            if pc > 0.0 && rng.f() < pc {
                // clear coat: a thin smooth lacquer over everything else
                let nd = reflect(d, n);
                if nd.dot(ng) <= 0.0 {
                    break;
                }
                d = nd;
            } else if rng.f() < ps {
                if m.rough < 0.04 {
                    let nd = reflect(d, n);
                    if nd.dot(ng) <= 0.0 {
                        break;
                    }
                    thr = thr.mul(fres) * (1.0 / ps);
                    d = nd;
                } else {
                    let Some((nd, vh, g1)) = ggx_sample(-d, n, m.rough, rng) else {
                        break;
                    };
                    if nd.dot(ng) <= 0.0 {
                        break;
                    }
                    let fh = f0 + (v(1.0, 1.0, 1.0) - f0) * (1.0 - vh).powi(5);
                    thr = thr.mul(fh) * (g1 / ps);
                    d = nd;
                }
            } else {
                let (t1, t2) = basis(n);
                let (a, b, c) = cosine(rng);
                d = (t1 * a + t2 * b + n * c).norm();
                thr = thr.mul(diff_w) * (1.0 / (1.0 - ps));
            }
            o = po;
            if bounce > 2 {
                let q = thr.max_c().clamp(0.05, 0.95);
                if rng.f() > q {
                    break;
                }
                thr = thr * (1.0 / q);
            }
        }
        (col, g_alb, g_n, g_d)
    }

    fn intersect(&self, o: V, d: V, tmax: f32) -> Option<Hit> {
        if self.nodes.is_empty() {
            return None;
        }
        let inv = v(1.0 / nz(d.x), 1.0 / nz(d.y), 1.0 / nz(d.z));
        let neg = [inv.x < 0.0, inv.y < 0.0, inv.z < 0.0];
        let mut best: Option<Hit> = None;
        let mut tbest = tmax;
        let mut stack = [0u32; 64];
        let mut sp = 0usize;
        let mut cur = 0u32;
        loop {
            let nd = &self.nodes[cur as usize];
            if aabb_hit(nd.lo, nd.hi, o, inv, tbest) {
                if nd.n > 0 {
                    for k in 0..nd.n {
                        let tri = (nd.a + k) as usize;
                        if let Some((t, u, w)) = tri_hit(
                            self.p[tri * 3],
                            self.p[tri * 3 + 1],
                            self.p[tri * 3 + 2],
                            o,
                            d,
                            tbest,
                        ) {
                            tbest = t;
                            best = Some(Hit { t, u, w, tri });
                        }
                    }
                } else {
                    let (near, far) = if neg[nd.axis as usize] {
                        (nd.a, cur + 1)
                    } else {
                        (cur + 1, nd.a)
                    };
                    if sp < 63 {
                        stack[sp] = far;
                        sp += 1;
                    }
                    cur = near;
                    continue;
                }
            }
            if sp == 0 {
                break;
            }
            sp -= 1;
            cur = stack[sp];
        }
        best
    }

    fn rebuild(&mut self) {
        let nt = self.p.len() / 3;
        self.nodes.clear();
        if nt == 0 {
            return;
        }
        let mut order: Vec<u32> = (0..nt as u32).collect();
        let cent: Vec<V> = (0..nt)
            .map(|i| (self.p[i * 3] + self.p[i * 3 + 1] + self.p[i * 3 + 2]) * (1.0 / 3.0))
            .collect();
        let bounds: Vec<(V, V)> = (0..nt)
            .map(|i| {
                let a = self.p[i * 3];
                let b = self.p[i * 3 + 1];
                let c = self.p[i * 3 + 2];
                (
                    v(
                        a.x.min(b.x).min(c.x),
                        a.y.min(b.y).min(c.y),
                        a.z.min(b.z).min(c.z),
                    ),
                    v(
                        a.x.max(b.x).max(c.x),
                        a.y.max(b.y).max(c.y),
                        a.z.max(b.z).max(c.z),
                    ),
                )
            })
            .collect();
        let mut nodes: Vec<Node> = Vec::with_capacity(nt);
        build(&mut nodes, &mut order, 0, nt, &cent, &bounds);
        // reorder triangles to leaf order
        let mut p = Vec::with_capacity(nt * 3);
        let mut n = Vec::with_capacity(nt * 3);
        let mut tm = Vec::with_capacity(nt);
        let mut tc = Vec::with_capacity(if self.tc.is_empty() { 0 } else { nt * 3 });
        for &o in &order {
            let o = o as usize;
            p.extend_from_slice(&self.p[o * 3..o * 3 + 3]);
            n.extend_from_slice(&self.n[o * 3..o * 3 + 3]);
            tm.push(self.tm[o]);
            if !self.tc.is_empty() {
                tc.extend_from_slice(&self.tc[o * 3..o * 3 + 3]);
            }
        }
        self.tc = tc;
        self.p = p;
        self.n = n;
        self.tm = tm;
        self.nodes = nodes;
    }

    /// Edge-aware a-trous wavelet filter (5 levels), guided by normal, albedo and depth.
    fn atrous(&self, col: &mut Vec<V>) {
        let (w, h) = (self.w, self.h);
        let k = 1.0 / self.spp as f32;
        let nrm: Vec<V> = self.nrm.iter().map(|n| (*n * k).norm()).collect();
        let alb: Vec<V> = self.alb.iter().map(|a| *a * k).collect();
        let dep: Vec<f32> = self.dep.iter().map(|d| d * k).collect();
        // fewer samples need a stronger filter
        let sigma_c = 4.0 / (1.0 + self.spp as f32 * 0.35);
        let kern = [1.0f32 / 16.0, 1.0 / 4.0, 3.0 / 8.0, 1.0 / 4.0, 1.0 / 16.0];
        let mut a = col.clone();
        let mut b = col.clone();
        for level in 0..5 {
            let step = 1i32 << level;
            let sc = sigma_c * (0.5f32).powi(level);
            for y in 0..h as i32 {
                for x in 0..w as i32 {
                    let i = y as usize * w + x as usize;
                    let c0 = a[i];
                    let mut sum = v(0.0, 0.0, 0.0);
                    let mut wsum = 0.0;
                    for dy in -2i32..=2 {
                        for dx in -2i32..=2 {
                            let xx = x + dx * step;
                            let yy = y + dy * step;
                            if xx < 0 || yy < 0 || xx >= w as i32 || yy >= h as i32 {
                                continue;
                            }
                            let j = yy as usize * w + xx as usize;
                            let dc = a[j] - c0;
                            let wc = (-(dc.dot(dc)) / (sc * sc * (c0.lum() + 0.05) + 1e-4)).exp();
                            let dn = (nrm[i].dot(nrm[j])).max(0.0).powf(32.0);
                            let da = alb[j] - alb[i];
                            let wa = (-(da.dot(da)) / 0.04).exp();
                            let dd = (dep[i] - dep[j]).abs() / (dep[i].abs() + 0.5);
                            let wd = (-dd * 8.0).exp();
                            let wt = kern[(dx + 2) as usize]
                                * kern[(dy + 2) as usize]
                                * wc
                                * dn
                                * wa
                                * wd;
                            sum = sum + a[j] * wt;
                            wsum += wt;
                        }
                    }
                    b[i] = if wsum > 1e-6 { sum * (1.0 / wsum) } else { c0 };
                }
            }
            std::mem::swap(&mut a, &mut b);
        }
        *col = a;
    }
}

impl V {
    fn min1(self) -> V {
        v(self.x.min(1.0), self.y.min(1.0), self.z.min(1.0))
    }
}

fn nz(x: f32) -> f32 {
    if x.abs() < 1e-12 {
        1e-12
    } else {
        x
    }
}

fn clamp_fire(c: V, max: f32) -> V {
    let m = c.max_c();
    if m > max {
        c * (max / m)
    } else {
        c
    }
}

fn reflect(d: V, n: V) -> V {
    d - n * (2.0 * d.dot(n))
}

#[derive(Clone, Copy)]
struct Light {
    pos: V,
    rad: V,
    axis: V,
    cos_o: f32,
    cos_i: f32,
    radius: f32,
}

fn basis(n: V) -> (V, V) {
    let a = if n.x.abs() > 0.9 {
        v(0.0, 1.0, 0.0)
    } else {
        v(1.0, 0.0, 0.0)
    };
    let t = n.cross(a).norm();
    (t, n.cross(t))
}

fn disc(rng: &mut Rng) -> (f32, f32) {
    let r = rng.f().sqrt();
    let a = rng.f() * 2.0 * PI;
    (r * a.cos(), r * a.sin())
}

fn cosine(rng: &mut Rng) -> (f32, f32, f32) {
    let (x, y) = disc(rng);
    (x, y, (1.0 - x * x - y * y).max(0.0).sqrt())
}

/// Draw a GGX microfacet normal visible to the local incoming direction (Heitz 2018).
fn ggx_visible_normal(ve: V, alpha: f32, rng: &mut Rng) -> Option<V> {
    if ve.z <= 1e-4 {
        return None;
    }
    let vh = v(alpha * ve.x, alpha * ve.y, ve.z).norm();
    let tt1 = if vh.z < 0.9999 {
        v(0.0, 0.0, 1.0).cross(vh).norm()
    } else {
        v(1.0, 0.0, 0.0)
    };
    let tt2 = vh.cross(tt1);
    let r = rng.f().sqrt();
    let phi = 2.0 * PI * rng.f();
    let a = r * phi.cos();
    let mut b = r * phi.sin();
    let s = 0.5 * (1.0 + vh.z);
    b = (1.0 - s) * (1.0 - a * a).max(0.0).sqrt() + s * b;
    let nh = tt1 * a + tt2 * b + vh * (1.0 - a * a - b * b).max(0.0).sqrt();
    Some(v(alpha * nh.x, alpha * nh.y, nh.z.max(0.0)).norm())
}

/// Visible-normal reflection: new direction, V.H and Smith G1 of the outgoing direction.
fn ggx_sample(ve_w: V, n: V, rough: f32, rng: &mut Rng) -> Option<(V, f32, f32)> {
    let alpha = (rough * rough).max(1e-3);
    let (t1, t2) = basis(n);
    let ve = v(ve_w.dot(t1), ve_w.dot(t2), ve_w.dot(n));
    let ne = ggx_visible_normal(ve, alpha, rng)?;
    let l = ne * (2.0 * ve.dot(ne)) - ve;
    if l.z <= 1e-4 {
        return None;
    }
    let g1 = 2.0 * l.z / (l.z + (alpha * alpha + (1.0 - alpha * alpha) * l.z * l.z).sqrt());
    let vdh = ve.dot(ne).clamp(0.0, 1.0);
    Some((t1 * l.x + t2 * l.y + n * l.z, vdh, g1))
}

fn dielectric_event(d: V, h: V, eta: f32, ior: f32, rng: &mut Rng) -> (V, bool) {
    let cosi = (-d).dot(h).clamp(0.0, 1.0);
    let sin2t = eta * eta * (1.0 - cosi * cosi);
    let r0 = ((ior - 1.0) / (ior + 1.0)).powi(2);
    let fr = r0 + (1.0 - r0) * (1.0 - cosi).powi(5);
    if sin2t > 1.0 || rng.f() < fr {
        (reflect(d, h), false)
    } else {
        (
            (d * eta + h * (eta * cosi - (1.0 - sin2t).sqrt())).norm(),
            true,
        )
    }
}

fn dielectric_direction(
    d: V,
    n: V,
    ng: V,
    rough: f32,
    eta: f32,
    ior: f32,
    rng: &mut Rng,
) -> (V, bool) {
    if rough < 0.04 {
        return dielectric_event(d, n, eta, ior, rng);
    }
    let (t1, t2) = basis(n);
    let view = -d;
    let ve = v(view.dot(t1), view.dot(t2), view.dot(n));
    let h = ggx_visible_normal(ve, (rough * rough).max(1e-3), rng)
        .map(|m| t1 * m.x + t2 * m.y + n * m.z)
        .filter(|h| h.dot(ng) > 0.0 && view.dot(*h) > 0.0)
        .unwrap_or(n);
    let (out, crossed) = dielectric_event(d, h, eta, ior, rng);
    if (out.dot(ng) < 0.0) != crossed {
        dielectric_event(d, ng, eta, ior, rng)
    } else {
        (out, crossed)
    }
}

fn tri_hit(a: V, b: V, c: V, o: V, d: V, tmax: f32) -> Option<(f32, f32, f32)> {
    let e1 = b - a;
    let e2 = c - a;
    let p = d.cross(e2);
    let det = e1.dot(p);
    if det.abs() < 1e-12 {
        return None;
    }
    let inv = 1.0 / det;
    let s = o - a;
    let u = s.dot(p) * inv;
    if !(0.0..=1.0).contains(&u) {
        return None;
    }
    let q = s.cross(e1);
    let w = d.dot(q) * inv;
    if w < 0.0 || u + w > 1.0 {
        return None;
    }
    let t = e2.dot(q) * inv;
    if t > 1e-5 && t < tmax {
        Some((t, u, w))
    } else {
        None
    }
}

fn build(
    nodes: &mut Vec<Node>,
    order: &mut [u32],
    start: usize,
    end: usize,
    cent: &[V],
    bounds: &[(V, V)],
) -> usize {
    let idx = nodes.len();
    let mut lo = v(f32::MAX, f32::MAX, f32::MAX);
    let mut hi = v(f32::MIN, f32::MIN, f32::MIN);
    let mut clo = lo;
    let mut chi = hi;
    for &o in &order[start..end] {
        let (l, h) = bounds[o as usize];
        lo = v(lo.x.min(l.x), lo.y.min(l.y), lo.z.min(l.z));
        hi = v(hi.x.max(h.x), hi.y.max(h.y), hi.z.max(h.z));
        let c = cent[o as usize];
        clo = v(clo.x.min(c.x), clo.y.min(c.y), clo.z.min(c.z));
        chi = v(chi.x.max(c.x), chi.y.max(c.y), chi.z.max(c.z));
    }
    let count = end - start;
    nodes.push(Node {
        lo,
        hi,
        a: start as u32,
        n: count as u32,
        axis: 0,
    });
    if count <= 4 {
        return idx;
    }
    let ext = chi - clo;
    let axis = if ext.x >= ext.y && ext.x >= ext.z {
        0
    } else if ext.y >= ext.z {
        1
    } else {
        2
    };
    if ext.axis(axis) < 1e-9 {
        return idx;
    }
    // binned surface area heuristic
    const BINS: usize = 12;
    let mut cnt = [0usize; BINS];
    let mut blo = [v(f32::MAX, f32::MAX, f32::MAX); BINS];
    let mut bhi = [v(f32::MIN, f32::MIN, f32::MIN); BINS];
    let k = BINS as f32 * 0.999 / ext.axis(axis);
    for &o in &order[start..end] {
        let b = (((cent[o as usize].axis(axis) - clo.axis(axis)) * k) as usize).min(BINS - 1);
        cnt[b] += 1;
        let (l, h) = bounds[o as usize];
        blo[b] = v(blo[b].x.min(l.x), blo[b].y.min(l.y), blo[b].z.min(l.z));
        bhi[b] = v(bhi[b].x.max(h.x), bhi[b].y.max(h.y), bhi[b].z.max(h.z));
    }
    let area = |l: V, h: V| {
        let e = h - l;
        if e.x < 0.0 {
            0.0
        } else {
            2.0 * (e.x * e.y + e.y * e.z + e.z * e.x)
        }
    };
    let mut best = (f32::MAX, 0usize);
    for split in 1..BINS {
        let (mut l1, mut h1, mut c1) = (
            v(f32::MAX, f32::MAX, f32::MAX),
            v(f32::MIN, f32::MIN, f32::MIN),
            0usize,
        );
        let (mut l2, mut h2, mut c2) = (l1, h1, 0usize);
        for b in 0..split {
            if cnt[b] > 0 {
                l1 = v(l1.x.min(blo[b].x), l1.y.min(blo[b].y), l1.z.min(blo[b].z));
                h1 = v(h1.x.max(bhi[b].x), h1.y.max(bhi[b].y), h1.z.max(bhi[b].z));
                c1 += cnt[b];
            }
        }
        for b in split..BINS {
            if cnt[b] > 0 {
                l2 = v(l2.x.min(blo[b].x), l2.y.min(blo[b].y), l2.z.min(blo[b].z));
                h2 = v(h2.x.max(bhi[b].x), h2.y.max(bhi[b].y), h2.z.max(bhi[b].z));
                c2 += cnt[b];
            }
        }
        if c1 == 0 || c2 == 0 {
            continue;
        }
        let cost = area(l1, h1) * c1 as f32 + area(l2, h2) * c2 as f32;
        if cost < best.0 {
            best = (cost, split);
        }
    }
    let leaf_cost = area(lo, hi) * count as f32;
    if best.0 == f32::MAX || (count <= 8 && best.0 >= leaf_cost) {
        // no useful split: fall back to the median for big nodes, keep a leaf for small ones
        if count <= 8 {
            return idx;
        }
    }
    let mid = {
        let (mut i, mut j) = (start, end);
        let split = if best.0 == f32::MAX { BINS / 2 } else { best.1 };
        let pivot = |o: u32| {
            (((cent[o as usize].axis(axis) - clo.axis(axis)) * k) as usize).min(BINS - 1) < split
        };
        while i < j {
            if pivot(order[i]) {
                i += 1;
            } else {
                j -= 1;
                order.swap(i, j);
            }
        }
        if i == start || i == end {
            order[start..end].sort_by(|a, b| {
                cent[*a as usize]
                    .axis(axis)
                    .partial_cmp(&cent[*b as usize].axis(axis))
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            (start + end) / 2
        } else {
            i
        }
    };
    build(nodes, order, start, mid, cent, bounds);
    let right = build(nodes, order, mid, end, cent, bounds);
    nodes[idx].n = 0;
    nodes[idx].a = right as u32;
    nodes[idx].axis = axis as u8;
    idx
}

#[cfg(test)]
mod tests {
    use super::*;

    fn quad(y: f32, s: f32) -> (Vec<f32>, Vec<f32>) {
        let p = vec![-s, y, -s, s, y, -s, s, y, s, -s, y, -s, s, y, s, -s, y, s];
        let n = vec![
            0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
            0.0,
        ];
        (p, n)
    }

    #[test]
    fn lit_floor_is_brighter_than_shadow() {
        let mut t = Tracer::new(32, 32);
        // floor plus a box-ish blocker (two triangles hovering above)
        let (mut p, mut n) = quad(0.0, 20.0);
        let (bp, bn) = quad(1.0, 1.0);
        p.extend(bp);
        n.extend(bn);
        t.set_scene(
            &p,
            &n,
            &[0, 0, 0, 0],
            &[0.8, 0.8, 0.8, 0.0, 0.8, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 0.0],
            &[],
        );
        t.set_env(&[
            0.3, 0.3, 0.3, 0.2, 0.3, 0.5, 0.1, 0.1, 0.1, 0.3, 0.0, 1.0, 0.0, 3.0, 3.0, 3.0, 0.5,
        ]);
        t.set_camera(&[
            0.0, 6.0, 0.001, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 60.0, 0.0, 0.0,
        ]);
        t.render(16);
        let img = t.image(true, -2.0);
        let px = |x: usize, y: usize| img[(y * 32 + x) * 4] as i32;
        // the sun is occluded under the blocker and free at the corner
        assert!(t
            .intersect(v(0.0, 0.01, 0.0), t.sun_dir, f32::MAX)
            .is_some());
        assert!(t
            .intersect(v(15.0, 0.01, 15.0), t.sun_dir, f32::MAX)
            .is_none());
        // the picture is lit, not black, and not clipped everywhere
        assert!(px(1, 1) > 30 && px(1, 1) < 250, "corner {}", px(1, 1));
        assert_eq!(t.samples(), 16);
    }

    #[test]
    fn bvh_matches_brute_force() {
        let mut t = Tracer::new(4, 4);
        let mut p = vec![];
        let mut n = vec![];
        for i in 0..200 {
            let f = i as f32;
            let (x, z) = ((f * 0.37).sin() * 5.0, (f * 0.91).cos() * 5.0);
            p.extend_from_slice(&[x, 0.0, z, x + 0.5, 0.0, z, x, 0.5, z + 0.3]);
            n.extend_from_slice(&[0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0]);
        }
        t.set_scene(&p, &n, &[], &[], &[]);
        let mut rng = Rng::new(7);
        for _ in 0..300 {
            let o = v(rng.f() * 10.0 - 5.0, 3.0, rng.f() * 10.0 - 5.0);
            let d = v(rng.f() - 0.5, -1.0, rng.f() - 0.5).norm();
            let fast = t.intersect(o, d, f32::MAX).map(|h| h.t);
            let mut slow: Option<f32> = None;
            for k in 0..t.p.len() / 3 {
                if let Some((tt, _, _)) = tri_hit(
                    t.p[k * 3],
                    t.p[k * 3 + 1],
                    t.p[k * 3 + 2],
                    o,
                    d,
                    slow.unwrap_or(f32::MAX),
                ) {
                    slow = Some(tt);
                }
            }
            assert_eq!(fast.is_some(), slow.is_some());
            if let (Some(a), Some(b)) = (fast, slow) {
                assert!((a - b).abs() < 1e-4);
            }
        }
    }
}

#[cfg(test)]
mod rough_transmission_tests {
    use super::*;

    #[test]
    fn clear_transmits_straight_while_frosted_scatters_without_becoming_opaque() {
        let n = v(0.0, 0.0, 1.0);
        let mut clear = Rng::new(731);
        let mut frost = Rng::new(731);
        let mut clear_through = 0;
        let mut frost_through = 0;
        let mut frost_spread = 0.0;
        for _ in 0..4096 {
            let (c, ct) = dielectric_direction(-n, n, n, 0.02, 1.0 / 1.5, 1.5, &mut clear);
            let (f, ft) = dielectric_direction(-n, n, n, 0.42, 1.0 / 1.5, 1.5, &mut frost);
            assert_eq!(ct, c.dot(n) < 0.0);
            assert_eq!(ft, f.dot(n) < 0.0);
            assert!((f.len() - 1.0).abs() < 1e-4);
            if ct {
                clear_through += 1;
                assert_eq!(c.x * c.x + c.y * c.y, 0.0);
            }
            if ft {
                frost_through += 1;
                frost_spread += f.x * f.x + f.y * f.y;
            }
        }
        assert!(clear_through > 3500 && frost_through > 3500);
        assert!(frost_spread / frost_through as f32 > 0.002);
    }

    #[test]
    fn grazing_frosted_exit_never_crosses_the_wrong_side() {
        let n = v(0.0, 0.0, 1.0);
        let d = v(1.0, 0.0, -0.05).norm();
        let mut rng = Rng::new(4);
        for _ in 0..1024 {
            let (out, crossed) = dielectric_direction(d, n, n, 0.7, 1.5, 1.5, &mut rng);
            assert_eq!(crossed, out.dot(n) < 0.0);
            assert!((out.len() - 1.0).abs() < 1e-4);
        }
    }
}
