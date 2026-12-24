//! Materials: 32 floats each from JavaScript, optional textures, and procedural surfaces evaluated at the hit point.
//! A procedural surface returns colour, roughness, metalness, glow and a height in metres; the height is turned into a
//! bumped normal, so brick, bark or asphalt holds detail at any distance without a single texture in memory.

use crate::math::*;

/// Floats per material in `set_materials`.
pub const STRIDE: usize = 32;

#[derive(Clone, Copy, Debug)]
pub struct Mat {
    pub albedo: V,
    pub metal: f32,
    pub rough: f32,
    pub emit: V,
    pub trans: f32,
    pub coat: f32,
    pub ior: f32,
    /// procedural kind, 0 for none (see `KINDS` in src/film/materials.js)
    pub kind: u32,
    pub b: V,
    pub scale: f32,
    pub bump: f32,
    pub wear: f32,
    /// texture slots, -1 for none: colour, normal, occlusion/roughness/metal, glow
    pub tex: [i32; 4],
    pub uv_scale: f32,
    pub nrm_k: f32,
    /// how much rain and puddles this surface takes, 0..1
    pub wet: f32,
    pub seed: i32,
    /// light passing through a thin leaf or cloth, 0..1
    pub leaf: f32,
    pub p1: f32,
    pub p2: f32,
    /// alpha below this is a hole (needs a colour texture)
    pub cut: f32,
    /// a single sheet of glass: rays pass straight through
    pub thin: bool,
    /// how much of the per-instance tint applies
    pub tint: f32,
}
impl Default for Mat {
    fn default() -> Mat {
        Mat {
            albedo: v(0.8, 0.8, 0.8),
            metal: 0.0,
            rough: 0.6,
            emit: ZERO,
            trans: 0.0,
            coat: 0.0,
            ior: 1.5,
            kind: 0,
            b: ZERO,
            scale: 1.0,
            bump: 1.0,
            wear: 0.3,
            tex: [-1; 4],
            uv_scale: 1.0,
            nrm_k: 1.0,
            wet: 0.0,
            seed: 0,
            leaf: 0.0,
            p1: 0.0,
            p2: 0.0,
            cut: 0.0,
            thin: false,
            tint: 1.0,
        }
    }
}
impl Mat {
    /// The first 12 floats, shared by the short and the long layout.
    pub fn short(m: &[f32]) -> Mat {
        Mat {
            albedo: v(m[0], m[1], m[2]),
            metal: m[3].clamp(0.0, 1.0),
            rough: m[4].clamp(0.02, 1.0),
            emit: v(m[5], m[6], m[7]),
            trans: m[8].clamp(0.0, 1.0),
            coat: m[9].clamp(0.0, 1.0),
            ior: m[10].clamp(1.0, 2.8),
            ..Mat::default()
        }
    }
    pub fn long(m: &[f32]) -> Mat {
        Mat {
            kind: m[11].max(0.0) as u32,
            b: v(m[12], m[13], m[14]),
            scale: if m[15] > 0.0 { m[15] } else { 1.0 },
            bump: m[16],
            wear: m[17].clamp(0.0, 1.0),
            tex: [m[18] as i32, m[19] as i32, m[20] as i32, m[21] as i32],
            uv_scale: if m[22] > 0.0 { m[22] } else { 1.0 },
            nrm_k: m[23],
            wet: m[24].clamp(0.0, 1.0),
            seed: m[25] as i32,
            leaf: m[26].clamp(0.0, 1.0),
            p1: m[27],
            p2: m[28],
            cut: m[29].clamp(0.0, 1.0),
            thin: m[30] > 0.5,
            tint: m[31].clamp(0.0, 1.0),
            ..Mat::short(m)
        }
    }
    /// Glows on its own, so it is worth aiming light samples at it.
    pub fn is_lamp(&self) -> bool {
        self.emit.max_c() > 0.05 && self.tex[3] < 0
    }
}

pub struct Tex {
    pub w: usize,
    pub h: usize,
    pub d: Vec<u8>,
    pub srgb: bool,
}
impl Tex {
    /// Bilinear, repeating; linear colour plus alpha.
    pub fn get(&self, u: f32, w: f32) -> (V, f32) {
        let x = (u - u.floor()) * self.w as f32 - 0.5;
        let y = (w - w.floor()) * self.h as f32 - 0.5;
        let (fx, fy) = (x - x.floor(), y - y.floor());
        let (xi, yi) = (x.floor() as i32, y.floor() as i32);
        let at = |i: i32, j: i32| {
            let o = (j.rem_euclid(self.h as i32) as usize * self.w
                + i.rem_euclid(self.w as i32) as usize)
                * 4;
            let s = |k: usize| {
                let c = self.d[o + k] as f32 / 255.0;
                if self.srgb {
                    c * (c * (c * 0.305_306_01 + 0.682_171_1) + 0.012_522_878)
                } else {
                    c
                }
            };
            (v(s(0), s(1), s(2)), self.d[o + 3] as f32 / 255.0)
        };
        let (a, b, c, d) = (
            at(xi, yi),
            at(xi + 1, yi),
            at(xi, yi + 1),
            at(xi + 1, yi + 1),
        );
        (
            a.0.lerp(b.0, fx).lerp(c.0.lerp(d.0, fx), fy),
            mix(mix(a.1, b.1, fx), mix(c.1, d.1, fx), fy),
        )
    }
}

/// What a procedural surface looks like at a point.
#[derive(Clone, Copy)]
pub struct Look {
    pub a: V,
    pub r: f32,
    pub m: f32,
    pub h: f32,
    pub e: V,
    pub coat: f32,
}

/// Where the pattern is read. `u` runs along the surface (level on walls), `w` up it.
#[derive(Clone, Copy)]
pub struct At {
    pub p: V,
    pub n: V,
    pub u: f32,
    pub w: f32,
    /// size of one pixel here, metres: detail finer than this is skipped
    pub fp: f32,
    pub seed: f32,
    /// view direction in the (u, w, inward) frame, for windows with rooms behind them
    pub view: V,
    pub lit: f32,
    pub time: f32,
}

fn rust(at: &At, m: &Mat, lk: &mut Look) {
    if m.wear <= 0.0 {
        return;
    }
    let (u, w) = (at.u * 1.7, at.w * 1.7);
    let run = n2(at.u * 9.0, at.w * 0.6, m.seed + 5) * 0.25;
    let f = fbm2(u, w, 5, m.seed) * 0.8 + run;
    let k = smooth(1.3 - m.wear * 0.62, 1.38 - m.wear * 0.62, f + 0.25);
    if k > 0.0 {
        let g = fbm2(u * 14.0, w * 14.0, 3, 3);
        lk.a =
            lk.a.lerp(v(0.32, 0.12, 0.045).lerp(v(0.12, 0.05, 0.03), g), k);
        lk.r = mix(lk.r, 0.92, k);
        lk.m = mix(lk.m, 0.0, k);
        lk.coat *= 1.0 - k;
        lk.h += k * (g - 0.3) * 0.002;
    }
}

fn brick(at: &At, a: V, b: V, seed: i32) -> Look {
    let (bw, bh, mo) = (0.23, 0.076, 0.011);
    let row = (at.w / bh).floor();
    let x = at.u / bw + (row as i32 & 1) as f32 * 0.5;
    let (fx, fy) = ((x - x.floor()) * bw, at.w - row * bh);
    let edge = fx.min(bw - fx).min(fy).min(bh - fy);
    let id = hash3(x.floor() as i32, row as i32, seed);
    let k = smooth(mo * 0.35, mo * 0.75, edge);
    let g = fbm2(
        at.u * 40.0,
        at.w * 40.0,
        if at.fp < 0.01 { 3 } else { 1 },
        seed,
    );
    let face = a.lerp(b, id * id) * (0.72 + 0.35 * id + 0.3 * (g - 0.5));
    Look {
        a: v(0.42, 0.4, 0.37).lerp(face, k)
            * (0.8 + 0.4 * fbm2(at.u * 0.7, at.w * 0.5, 3, seed + 9)),
        r: 0.9,
        m: 0.0,
        h: k * (0.006 + id * 0.002) + g * 0.0025,
        e: ZERO,
        coat: 0.0,
    }
}

/// Reads the pattern. `fine` is false for blurry secondary bounces, where only the colour matters.
pub fn look(m: &Mat, at: &At, fine: bool) -> Look {
    let mut l = Look {
        a: m.albedo,
        r: m.rough,
        m: m.metal,
        h: 0.0,
        e: ZERO,
        coat: m.coat,
    };
    let (u, w, s) = (at.u, at.w, m.seed);
    let oct = |n: u32| if fine { n } else { n.min(2) };
    let near = fine && at.fp < 0.006;
    match m.kind {
        // mottled: paint, clay, anything that should not be perfectly even
        1 => {
            let f = fbm2(u * 2.2, w * 2.2, oct(5), s);
            l.a = l.a.lerp(m.b, smooth(0.35, 0.75, f) * m.wear);
            l.r = (l.r + (f - 0.5) * 0.3).clamp(0.03, 1.0);
            if near {
                l.h = fbm2(u * 60.0, w * 60.0, 3, s) * 0.0012;
            }
        }
        // concrete: form joints, streaks, pores
        2 => {
            let f = fbm2(u * 0.9, w * 0.9, oct(5), s);
            let streak = fbm2(u * 5.0, w * 0.35, oct(3), s + 3);
            l.a = l.a * (0.72 + 0.5 * f) * (1.0 - m.wear * 0.75 * smooth(0.5, 0.85, streak));
            l.h = f * 0.004;
            if near {
                let (d, _, id) = vor2(u * 26.0, w * 26.0, s);
                let pore = (1.0 - smooth(0.06, 0.2, d)) * (id > 0.72) as i32 as f32;
                l.h -= pore * 0.004;
                l.a = l.a * (1.0 - pore * 0.45) * (0.93 + 0.14 * n2(u * 130.0, w * 130.0, s));
                l.h += n2(u * 90.0, w * 90.0, s) * 0.0006;
            }
            if m.p1 > 0.0 {
                let e = |x: f32, q: f32| {
                    let f = x / q - (x / q).floor();
                    f.min(1.0 - f) * q
                };
                let j = 1.0 - smooth(0.006, 0.013, e(u, m.p1 * 1.6).min(e(w, m.p1)));
                l.h -= j * 0.012;
                l.a = l.a * (1.0 - j * 0.45);
            }
        }
        3 => {
            l = brick(at, m.albedo, m.b, s);
            let st = fbm2(u * 3.0, w * 0.3, oct(3), s + 4);
            l.a = l.a * (1.0 - m.wear * 0.6 * smooth(0.5, 0.8, st));
        }
        // asphalt: stone chips, cracks, tar patches, oil
        4 => {
            let big = fbm2(u * 0.35, w * 0.35, oct(4), s);
            l.a = l.a * (0.7 + 0.6 * big);
            let patch = smooth(0.6, 0.62, fbm2(u * 0.18, w * 0.18, 2, s + 7));
            l.a = l.a * (1.0 - 0.35 * patch * m.wear);
            if fine && at.fp < 0.03 {
                let (d, _, id) = vor2(u * 95.0, w * 95.0, s);
                l.a = l.a * (0.75 + 0.75 * id * id);
                l.h += (0.5 - d) * 0.0035;
            }
            let wob = (fbm2(u * 1.3, w * 1.3, oct(4), s + 2) - 0.5) * 1.6;
            let (d1, d2, id) = vor2(u * 0.32 + wob, w * 0.32 - wob, s + 11);
            let crack = (1.0 - smooth(0.0, 0.014, d2 - d1)) * smooth(0.75 - m.wear, 0.95, id + 0.2);
            l.a = l.a * (1.0 - 0.75 * crack);
            l.h -= crack * 0.012;
            let oil = smooth(0.68, 0.8, fbm2(u * 0.8, w * 0.8, 3, s + 21));
            l.r = mix(l.r, 0.45, oil * 0.7);
        }
        // paving slabs or tiles of side p1
        5 | 21 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 0.4 };
            let (x, y) = (u / q, w / q);
            let (fx, fy) = (x - x.floor(), y - y.floor());
            let id = hash3(x.floor() as i32, y.floor() as i32, s);
            let gap = if m.kind == 5 { 0.006 } else { 0.0025 };
            let e = fx.min(1.0 - fx).min(fy).min(1.0 - fy) * q;
            let k = smooth(gap * 0.5, gap * 1.6, e);
            let f = fbm2(u * 1.1, w * 1.1, oct(4), s);
            if m.kind == 5 {
                l.a = l.a * (0.78 + 0.28 * id + 0.3 * (f - 0.5));
                if near {
                    let g = fbm2(u * 70.0, w * 70.0, 2, s);
                    l.a = l.a * (0.85 + 0.3 * g);
                    l.h += g * 0.0012;
                }
                l.h += id * 0.003;
            } else {
                l.a = l.a.lerp(m.b, (id > 0.86) as i32 as f32 * m.wear) * (0.94 + 0.1 * id);
                l.r = (l.r + (f - 0.45) * 0.25 * m.wear).max(0.03);
                l.h += (hash3(x.floor() as i32, y.floor() as i32, s + 1) - 0.5) * 0.004 * fx;
            }
            l.a = v(0.2, 0.19, 0.18).lerp(l.a, k);
            l.r = mix(0.95, l.r, k);
            l.h += k * gap;
        }
        // rock: strata, folds, lichen
        6 => {
            let p = at.p;
            let warp = fbm3(p * 0.6, oct(4));
            let st = fbm2(p.y * 2.6 + warp * 5.0, (p.x + p.z) * 0.12, oct(4), s);
            let f = fbm3(p * 2.7, oct(6));
            let ridge = 1.0 - (2.0 * f - 1.0).abs();
            l.a = l.a.lerp(m.b, st) * (0.45 + 0.95 * f);
            let li = smooth(0.62, 0.75, fbm3(p * 1.3 + v(9.0, 2.0, 4.0), oct(4))) * at.n.y.max(0.0);
            l.a = l.a.lerp(v(0.2, 0.21, 0.1), li * m.wear);
            l.h = ridge * 0.07 + st * 0.03;
            if near {
                l.h += fbm3(p * 24.0, 3) * 0.008;
            }
        }
        // landscape: soil or grass by slope, rock on the steep parts, sand low, snow high. p1 snow line, p2 beach line
        7 => {
            let p = at.p;
            let f = fbm2(p.x * 0.11, p.z * 0.11, oct(5), s);
            let g = fbm2(p.x * 1.9, p.z * 1.9, oct(5), s + 3);
            let steep = 1.0 - smooth(0.66, 0.84, at.n.y + (g - 0.5) * 0.3);
            let mut c = m
                .albedo
                .lerp(m.albedo.mul(v(1.45, 1.05, 0.6)), smooth(0.4, 0.7, f));
            c = c.lerp(v(0.2, 0.135, 0.08), smooth(0.58, 0.7, g) * m.wear) * (0.65 + 0.7 * g);
            let st = fbm2(p.y * 0.5 + g * 1.5, (p.x + p.z) * 0.03, oct(4), s + 5);
            let rock = m.b * (0.5 + 0.9 * st) * (0.6 + 0.8 * g);
            c = c.lerp(rock, steep);
            l.r = 0.95;
            l.h = g * mix(0.05, 0.35, steep);
            if m.p2 > -900.0 {
                let k = 1.0 - smooth(m.p2, m.p2 + 1.6, p.y + (f - 0.5) * 3.0);
                c = c.lerp(v(0.62, 0.5, 0.35) * (0.85 + 0.3 * g), k * (1.0 - steep));
                l.h *= 1.0 - 0.8 * k;
            }
            if m.p1 > 0.0 {
                let k = smooth(m.p1, m.p1 * 1.15 + 2.0, p.y + (f - 0.5) * m.p1 * 0.5)
                    * smooth(0.45, 0.72, at.n.y + (g - 0.5) * 0.25);
                c = c.lerp(v(0.86, 0.89, 0.94), k);
                l.r = mix(l.r, 0.55, k);
                l.h *= 1.0 - 0.75 * k;
            }
            if fine && at.fp < 0.03 {
                let q = fbm2(p.x * 17.0, p.z * 17.0, 3, s);
                c = c * (0.7 + 0.6 * q);
                l.h += q * 0.02;
            }
            l.a = c;
        }
        // boards of width p1
        8 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 0.14 };
            let col = (w / q).floor();
            let id = hash3(col as i32, 0, s);
            let x = u / 2.1 + id * 5.0;
            let id2 = hash3(col as i32, x.floor() as i32, s + 1);
            let (fy, fx) = (w - col * q, (x - x.floor()) * 2.1);
            let e = fy.min(q - fy).min(fx).min(2.1 - fx);
            let k = smooth(0.001, 0.004, e);
            let wav = n2(u * 0.9 + id2 * 40.0, w * 5.0, s) * 3.0;
            let ring = fbm2(u * 1.4 + id2 * 31.0, w * 55.0 + wav * 4.0, oct(4), s);
            l.a = l.a.lerp(m.b, ring * 0.8) * (0.7 + 0.45 * id2);
            l.a = l.a * (0.25 + 0.75 * k);
            l.a =
                l.a.lerp(v(0.3, 0.29, 0.27), m.wear * 0.7 * fbm2(u, w, oct(4), s + 8));
            l.r = (l.r + (ring - 0.5) * 0.3).clamp(0.05, 1.0);
            l.h = k * 0.004 + ring * 0.0014 + id2 * 0.001;
        }
        // bark
        9 => {
            let p = at.p;
            let a = p.z.atan2(p.x);
            // read on a circle, so the plates close around the trunk without a seam
            let b =
                a + (n3(v(a.cos() * 1.6, p.y * 1.3, a.sin() * 1.6 + s as f32 * 9.0)) - 0.5) * 0.5;
            let f = fbm3(
                v(b.cos() * 5.0, p.y * 1.4, b.sin() * 5.0 + s as f32 * 9.0),
                oct(5),
            );
            let r = 1.0 - (2.0 * f - 1.0).abs() * 1.8;
            l.a = m.b.lerp(m.albedo, smooth(0.1, 0.8, 1.0 - r)) * (0.65 + 0.6 * f);
            l.a = l.a.lerp(
                v(0.09, 0.13, 0.04),
                m.wear * smooth(0.5, 0.75, fbm3(p * 1.7, oct(3))),
            );
            l.h = -r.max(0.0) * 0.035;
        }
        // painted metal with chips and rust
        10 => {
            l.h = n2(u * 45.0, w * 45.0, s) * 0.0002;
            l.a = l.a * (0.86 + 0.2 * fbm2(u * 0.8, w * 0.8, oct(3), s + 2));
            rust(at, m, &mut l);
        }
        // corrugated sheet
        11 => {
            let sheet = (u / 0.84).floor();
            let id = hash3(sheet as i32, (w / 2.4).floor() as i32, s);
            l.a = l.a.lerp(m.b, (id > 0.6) as i32 as f32 * 0.8) * (0.8 + 0.3 * id);
            l.h = (u * std::f32::consts::TAU / 0.105).sin() * 0.011;
            rust(at, m, &mut l);
        }
        // plaster that peels back to brick
        12 => {
            let f = fbm2(u * 0.7, w * 0.7, oct(5), s);
            let g = fbm2(u * 6.0, w * 6.0, oct(4), s + 2);
            l.a = l.a * (0.82 + 0.3 * f);
            let low = (1.0 - smooth(0.0, 1.3, w + (g - 0.5) * 1.6)) * 0.5;
            l.a = l.a.lerp(l.a.mul(v(0.45, 0.38, 0.3)), low * m.wear);
            let st = smooth(0.52, 0.8, fbm2(u * 4.0, w * 0.25, oct(3), s + 6));
            l.a = l.a * (1.0 - 0.45 * st * m.wear);
            l.h = g * 0.004;
            let peel = smooth(0.0, 0.012, f * 0.75 + g * 0.25 - (0.92 - m.wear * 0.36));
            if peel > 0.0 {
                let br = brick(at, v(0.42, 0.17, 0.1), v(0.3, 0.12, 0.08), s);
                l.a = l.a.lerp(br.a, peel);
                l.h = mix(l.h + 0.016, br.h, peel);
            }
        }
        // roof tiles
        13 => {
            let (rw, rh) = (0.21, 0.3);
            let (x, y) = (u / rw, w / rh);
            let (fx, fy) = (x - x.floor(), y - y.floor());
            let id = hash3(x.floor() as i32, y.floor() as i32, s);
            l.a =
                l.a.lerp(m.b, id * 0.6) * (0.6 + 0.4 * id) * (0.35 + 0.65 * smooth(0.0, 0.12, fy));
            l.a = l.a * (0.8 + 0.4 * fbm2(u * 0.8, w * 0.8, oct(3), s));
            l.h = (fx * std::f32::consts::PI).sin() * 0.03 + (1.0 - fy) * 0.025;
        }
        // a window with a room behind it, p1 wide and p2 high. Some rooms are lit.
        14 => {
            let (rw, rh) = (
                if m.p1 > 0.0 { m.p1 } else { 2.0 },
                if m.p2 > 0.0 { m.p2 } else { 2.8 },
            );
            let (cx, cy) = ((u / rw).floor(), (w / rh).floor());
            let id = |k: i32| hash3(cx as i32 + (at.seed * 977.0) as i32, cy as i32, s + k);
            let (px, py, depth) = (u - cx * rw, w - cy * rh, 2.2 + 2.0 * id(1));
            let d = at.view;
            let tx = if d.x > 0.0 {
                (rw - px) / d.x
            } else {
                -px / d.x.min(-1e-4)
            };
            let ty = if d.y > 0.0 {
                (rh - py) / d.y
            } else {
                -py / d.y.min(-1e-4)
            };
            let tz = depth / d.z.max(1e-3);
            let t = tx.min(ty).min(tz);
            let hit = v(px + d.x * t, py + d.y * t, d.z * t);
            let wall = v(0.55, 0.5, 0.44)
                .lerp(v(0.32, 0.4, 0.5), id(2))
                .lerp(v(0.6, 0.42, 0.3), id(3) * 0.6);
            let mut c = if t == ty {
                if d.y > 0.0 {
                    v(0.8, 0.79, 0.76)
                } else {
                    v(0.2, 0.13, 0.08)
                }
            } else {
                wall
            };
            if t == tz {
                // a few dark shapes against the back wall: shelves, a door, a picture
                let q = hash3(
                    (hit.x * 2.4).floor() as i32,
                    (hit.y * 1.6).floor() as i32,
                    (id(4) * 999.0) as i32,
                );
                let furn = (hit.y < 0.9 && id(5) > 0.3) as i32 as f32 * 0.65;
                c = c * (1.0 - furn) * if q > 0.8 && hit.y > 0.9 { 0.35 } else { 1.0 };
            }
            // blinds and curtains sit just behind the glass
            let blind = id(6);
            let cover = if blind > 0.72 {
                py > rh * (0.35 + 0.5 * id(7))
            } else {
                blind > 0.55 && (px < rw * 0.2 || px > rw * 0.8)
            };
            if cover {
                let slat = if blind > 0.72 {
                    0.75 + 0.25 * (py * 90.0).sin()
                } else {
                    0.7 + 0.3 * (px * 60.0).sin()
                };
                c = v(0.72, 0.68, 0.6) * slat;
            }
            let lit = id(8) < at.lit;
            let warm = v(1.0, 0.72, 0.42).lerp(v(0.8, 0.92, 1.0), (id(9) > 0.75) as i32 as f32);
            let fall =
                1.0 / (0.6 + 0.35 * v(hit.x - rw * 0.5, hit.y - rh, hit.z - depth * 0.5).len());
            l.e = if lit {
                c.mul(warm) * (m.wear.max(0.05) * 5.0 * (0.4 + 0.9 * id(10)) * fall)
            } else {
                ZERO
            };
            l.a = c * 0.1;
            l.r = 0.03;
            l.m = 0.0;
            l.coat = 1.0;
            l.h = (n2(u * 0.8 + cx * 3.0, w * 0.8, s) - 0.5) * 0.004;
        }
        // water: p1 wave height, p2 wave scale
        15 => {
            let k = if m.p2 > 0.0 { m.p2 } else { 1.0 };
            let t = at.time;
            let (x, y) = (at.p.x / k, at.p.z / k);
            let mut h = 0.0;
            let mut a = 1.0;
            let mut f = 0.55;
            let (mut wx, mut wy) = (0.0, 0.0);
            let n = if at.fp > 0.6 { 4 } else { 9 };
            for i in 0..n {
                let ang = 0.7 + (hash3(i, 3, s) - 0.5) * 2.6;
                let (c, q) = (ang.cos(), ang.sin());
                let ph = (x + wx) * c * f + (y + wy) * q * f + t * f.sqrt() * 2.1 + i as f32 * 1.7;
                let v0 = (ph.sin() - 1.0).exp();
                let dv = v0 * ph.cos() * a * 0.35;
                h += v0 * a;
                wx -= c * dv;
                wy -= q * dv;
                a *= 0.72;
                f *= 1.55;
            }
            if at.fp < 0.25 {
                h += fbm2(
                    x * 3.0 + t * 0.4,
                    y * 3.0 + t * 0.3,
                    if at.fp < 0.03 { 4 } else { 2 },
                    s,
                ) * 0.45;
            }
            l.h = h * m.p1;
            let foam = smooth(2.35, 2.9, h + fbm2(x * 2.2, y * 2.2, oct(4), s + 5) * 0.9) * m.wear;
            l.a = l.a.lerp(v(0.8, 0.85, 0.87), foam);
            l.r = mix(l.r, 0.8, foam);
        }
        // sand with wind ripples
        16 => {
            let f = fbm2(u * 0.35, w * 0.35, oct(4), s);
            let ph =
                (u * 0.94 + w * 0.34 + f * 5.0 + fbm2(u * 1.6, w * 1.6, oct(3), s) * 0.5) * 34.0;
            let rip = ph.sin() * 0.5 + 0.5;
            l.a = l.a * (0.78 + 0.3 * f + 0.1 * rip);
            l.h = rip * 0.014 * smooth(0.3, 0.6, f) * m.wear.max(0.1) * 2.0;
            if near {
                let g = n2(u * 240.0, w * 240.0, s);
                l.a = l.a * (0.85 + 0.3 * g);
                l.h += g * 0.0006;
            }
        }
        // snow
        17 => {
            let f = fbm2(u * 0.6, w * 0.6, oct(5), s);
            l.a = l.a * (0.92 + 0.1 * f);
            l.h = f * 0.05;
            if near {
                l.h += n2(u * 90.0, w * 90.0, s) * 0.0025;
            }
        }
        // woven cloth
        18 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 0.0016 };
            l.a = l.a * (0.85 + 0.25 * fbm2(u * 3.0, w * 3.0, oct(3), s));
            if at.fp < q * 1.5 && fine {
                let (x, y) = (u / q, w / q);
                let over = ((x.floor() + y.floor()) as i32 & 1) == 0;
                let (fx, fy) = (x - x.floor() - 0.5, y - y.floor() - 0.5);
                let r = if over {
                    1.0 - fx * fx * 4.0
                } else {
                    1.0 - fy * fy * 4.0
                };
                l.a = l.a.lerp(m.b, if over { 0.0 } else { m.wear }) * (0.55 + 0.5 * r);
                l.h = r * q * 0.3;
            }
            l.h += fbm2(u * 7.0, w * 2.0, oct(3), s) * 0.012 * m.p2;
        }
        // leaves: every plant and every leaf a little different
        19 => {
            let f = n3(at.p * 1.7 + v(at.seed * 90.0, 0.0, 3.0));
            let g = n3(at.p * 23.0);
            l.a = l.a.lerp(m.b, smooth(0.35, 0.85, f * 0.6 + at.seed * 0.4)) * (0.6 + 0.8 * g);
        }
        // marble
        20 => {
            let p = at.p;
            let f = fbm3(p * 1.6, oct(5));
            let vein = 1.0 - ((p.x + p.y * 0.7 + p.z * 0.5) * 1.8 + f * 7.0).sin().abs();
            let thin = 1.0 - ((p.x * 0.6 - p.y + p.z) * 4.6 + f * 11.0).sin().abs();
            l.a = l.a.lerp(m.b, vein.powi(5) * 0.85 + thin.powi(9) * 0.4) * (0.88 + 0.2 * f);
        }
        // panelled hull or machine: plates split again and again, seams, bolts, lit slots
        22 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 1.6 };
            let (mut x, mut y, mut sz) = (u / q, w / q, 1.0f32);
            let (mut ix, mut iy) = (x.floor() as i32, y.floor() as i32);
            (x, y) = (x - x.floor(), y - y.floor());
            for d in 0..4 {
                if hash3(ix, iy, s + d) < 0.36 && d > 0 {
                    break;
                }
                if hash3(ix, iy, s + 40 + d) < 0.5 {
                    x *= 2.0;
                    ix = ix * 2 + 7 * d + (x > 1.0) as i32;
                    x -= x.floor().min(1.0);
                    sz *= 0.75;
                } else {
                    y *= 2.0;
                    iy = iy * 2 + 5 * d + (y > 1.0) as i32;
                    y -= y.floor().min(1.0);
                    sz *= 0.75;
                }
            }
            let e = x.min(1.0 - x).min(y).min(1.0 - y) * q * sz * 0.6;
            let id = hash3(ix, iy, s + 90);
            let k = smooth(0.004, 0.012, e);
            l.a = l.a.lerp(m.b, (id > 0.82) as i32 as f32) * (0.62 + 0.45 * id);
            l.a = l.a * (0.3 + 0.7 * k) * (0.85 + 0.3 * fbm2(u * 2.0, w * 0.6, oct(4), s));
            l.r = (l.r + (hash3(ix, iy, s + 91) - 0.5) * 0.35).clamp(0.08, 0.95);
            l.h = k * (0.012 + 0.02 * id);
            let kind = hash3(ix, iy, s + 92);
            if kind > 0.86 {
                let g = (y * 14.0).fract();
                l.h -= smooth(0.2, 0.5, g) * smooth(1.0, 0.7, g) * 0.014 * k;
                l.a = l.a * (0.55 + 0.45 * g);
            } else if kind < 0.05 * at.lit * 2.0
                && (0.35..0.65).contains(&y)
                && (0.15..0.85).contains(&x)
            {
                l.e = m.b.lerp(v(1.0, 0.8, 0.5), 0.5) * 4.0;
            }
            rust(
                at,
                &Mat {
                    wear: m.wear * 0.75,
                    ..*m
                },
                &mut l,
            );
        }
        // brushed metal
        24 => {
            let g = fbm2(u * 3.0, w * 700.0, 2, s);
            l.r = (l.r + (g - 0.5) * 0.25).clamp(0.05, 1.0);
            l.a = l.a * (0.9 + 0.2 * g);
            if near {
                l.h = g * 0.00012;
            }
        }
        // car paint: flakes under a clear coat
        27 => {
            if near {
                let g = hash3((u * 2200.0) as i32, (w * 2200.0) as i32, s);
                l.a = l.a * (0.85 + 0.5 * g * g);
            }
            l.coat = 1.0;
            let dirt =
                (1.0 - smooth(0.2, 0.75, at.p.y)) * fbm2(u * 4.0, w * 4.0, oct(4), s) * m.wear;
            l.a = l.a.lerp(v(0.16, 0.13, 0.1), dirt);
            l.coat *= 1.0 - dirt;
        }
        // cobbles and gravel, stones of size p1
        29 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 0.12 };
            let (d1, d2, id) = vor2(u / q, w / q, s);
            let k = smooth(0.02, 0.28, d2 - d1);
            let g = fbm2(u * 30.0, w * 30.0, oct(3), s);
            l.a = l.a.lerp(m.b, id) * (0.6 + 0.5 * id) * (0.7 + 0.5 * g);
            l.a = v(0.07, 0.06, 0.05).lerp(l.a, k);
            l.h = k * q * (0.22 + 0.1 * id) + g * 0.003;
        }
        // ice
        30 => {
            let (d1, d2, _) = vor2(u * 0.5 + fbm2(u, w, 3, s), w * 0.5, s);
            let c = 1.0 - smooth(0.0, 0.03, d2 - d1);
            let f = fbm2(u * 1.4, w * 1.4, oct(5), s);
            l.a =
                l.a.lerp(v(0.9, 0.95, 1.0), c * 0.7 + smooth(0.5, 0.8, f) * 0.5);
            l.r = (l.r + smooth(0.45, 0.8, f) * 0.4).min(0.9);
            l.h = f * 0.01 - c * 0.006;
        }
        // lava: glowing cracks in black crust
        31 => {
            let q = fbm2(u * 0.8, w * 0.8, oct(5), s);
            let (d1, d2, _) = vor2(u * 0.9 + q * 1.5, w * 0.9 - q * 1.5 + at.time * 0.05, s);
            let k = 1.0 - smooth(0.0, 0.1 + 0.22 * q, d2 - d1);
            l.a = l.a * (0.5 + q);
            l.h = (1.0 - k) * 0.12 + q * 0.08;
            l.e = v(1.0, 0.24, 0.035) * (k * k * 9.0) + v(1.0, 0.6, 0.15) * (k.powi(6) * 9.0);
        }
        // hexagons of size p1
        34 => {
            let q = if m.p1 > 0.0 { m.p1 } else { 0.1 };
            let (x, y) = (u / q, w / (q * 0.866));
            let mut best = (9.0f32, 0i32, 0i32, 9.0f32);
            for j in 0..2 {
                let ry = y.floor() + j as f32;
                let off = (ry as i32 & 1) as f32 * 0.5;
                let rx = (x - off).round();
                let (dx, dy) = (x - off - rx, (y - ry) * 0.866);
                let d = dx * dx + dy * dy;
                let e = 0.5 - dx.abs().max(dx.abs() * 0.5 + dy.abs() * 0.866);
                if d < best.0 {
                    best = (d, rx as i32, ry as i32, e);
                }
            }
            let id = hash3(best.1, best.2, s);
            let k = smooth(0.01, 0.05, best.3);
            l.a = v(0.05, 0.05, 0.05).lerp(l.a.lerp(m.b, (id > 0.6) as i32 as f32), k)
                * (0.85 + 0.2 * id);
            l.h = k * 0.004;
        }
        // carpet, moss, short fur
        35 => {
            let f = fbm2(u * 1.6, w * 1.6, oct(4), s);
            let g = if near {
                fbm2(u * 160.0, w * 160.0, 2, s)
            } else {
                0.5
            };
            l.a = l.a.lerp(m.b, smooth(0.4, 0.7, f)) * (0.55 + 0.9 * g);
            l.h = g * 0.006 + f * 0.01;
        }
        _ => {}
    }
    l
}

/// Rain on a surface that faces up: darker, smoother, and flat mirror puddles in the low spots.
pub fn soak(l: &mut Look, at: &At, wet: f32) -> f32 {
    let up = smooth(0.55, 0.95, at.n.y);
    let low =
        fbm2(at.p.x * 0.42, at.p.z * 0.42, 4, 77) * 0.8 + (0.5 - l.h * 14.0).clamp(0.0, 1.0) * 0.2;
    let pud = up * smooth(0.64 - wet * 0.22, 0.72 - wet * 0.2, low);
    let damp = wet * (0.35 + 0.65 * up);
    l.a = l.a * (1.0 - 0.45 * damp) * (1.0 - 0.35 * pud);
    l.r = mix(l.r, (l.r * 0.42).max(0.08), damp);
    l.r = mix(l.r, 0.025, pud);
    l.m *= 1.0 - pud;
    pud
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_surface_stays_finite_and_in_range() {
        for kind in 0..40 {
            let m = Mat {
                kind,
                b: v(0.3, 0.2, 0.1),
                p1: 0.4,
                p2: 1.0,
                ..Mat::default()
            };
            for i in 0..300 {
                let f = i as f32;
                let p = v(
                    (f * 0.7).sin() * 30.0,
                    f * 0.11 - 9.0,
                    (f * 1.3).cos() * 30.0,
                );
                let at = At {
                    p,
                    n: v(0.0, 1.0, 0.0),
                    u: p.x,
                    w: p.z,
                    fp: 0.001,
                    seed: 0.3,
                    view: v(0.2, -0.1, 0.97),
                    lit: 0.5,
                    time: 1.0,
                };
                let l = look(&m, &at, true);
                for x in [l.a.x, l.a.y, l.a.z, l.r, l.m, l.h, l.e.x, l.e.y, l.e.z] {
                    assert!(x.is_finite(), "kind {kind}");
                }
                assert!(
                    l.a.max_c() < 2.0
                        && l.a.x >= 0.0
                        && (0.0..=1.3).contains(&l.r)
                        && l.h.abs() < 20.0,
                    "kind {kind} {:?} {}",
                    l.a,
                    l.r
                );
            }
        }
    }
}
