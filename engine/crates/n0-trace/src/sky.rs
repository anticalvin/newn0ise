//! The sky: either the simple three-colour gradient of the 3D page, or a physical atmosphere (Rayleigh, Mie and ozone, single
//! scattering plus a small multiple-scattering term) kept in a small table, with procedural clouds, stars and a moon on top.

use crate::math::*;
use std::f32::consts::PI;

const AW: usize = 48;
const AH: usize = 64;

/// Surroundings as rows from straight up to straight down; a row runs once around from -x through -z.
pub struct EnvMap {
    pub w: usize,
    pub h: usize,
    pub px: Vec<V>,
}
impl EnvMap {
    pub fn new(w: usize, h: usize, rgb: &[f32]) -> EnvMap {
        let px = rgb.chunks_exact(3).map(|c| v(c[0], c[1], c[2])).collect();
        EnvMap { w, h, px }
    }
    fn look(&self, d: V) -> V {
        let u = d.z.atan2(d.x) / std::f32::consts::TAU + 0.5;
        let q = d.y.clamp(-1.0, 1.0).acos() / std::f32::consts::PI;
        let (x, y) = (u * self.w as f32 - 0.5, q * self.h as f32 - 0.5);
        let (fx, fy) = (x - x.floor(), y - y.floor());
        let at = |i: i32, j: i32| {
            let i = i.rem_euclid(self.w as i32) as usize;
            self.px[j.clamp(0, self.h as i32 - 1) as usize * self.w + i]
        };
        let (i, j) = (x.floor() as i32, y.floor() as i32);
        let a = at(i, j).lerp(at(i + 1, j), fx);
        a.lerp(at(i, j + 1).lerp(at(i + 1, j + 1), fx), fy)
    }
}

pub struct Sky {
    pub horizon: V,
    pub zenith: V,
    pub ground: V,
    pub k: f32,
    pub lut: Vec<V>,
    pub sun_dir: V,
    pub sun_col: V,
    pub sun_cos: f32,
    /// what the camera sees behind everything instead of the sky
    pub plain: Option<V>,
    /// surroundings as a picture: a sharp one for camera and mirror rays, a soft one for everything else (so it adds no noise)
    pub maps: Option<[EnvMap; 2]>,
    /// average colour of the whole sky, used by fog
    pub amb: V,
    cover: f32,
    cloud_k: f32,
    seed: i32,
    night: bool,
    glow: V,
    stars: f32,
    cirrus: f32,
    fwd: V,
    side: V,
}

const RE: f32 = 6_360_000.0;
const RA: f32 = 6_440_000.0;
const BR: V = v(5.8e-6, 13.5e-6, 33.1e-6);
const BO: V = v(0.65e-6, 1.881e-6, 0.085e-6);

fn shell(o: V, d: V, r: f32) -> f32 {
    let b = o.dot(d);
    let c = o.dot(o) - r * r;
    let q = b * b - c;
    if q < 0.0 {
        -1.0
    } else {
        -b + q.sqrt()
    }
}
fn dens(h: f32) -> (f32, f32, f32) {
    (
        (-h / 8000.0).exp(),
        (-h / 1200.0).exp(),
        (1.0 - (h - 25_000.0).abs() / 15_000.0).max(0.0),
    )
}
fn ext(c: V) -> V {
    v((-c.x).exp(), (-c.y).exp(), (-c.z).exp())
}
/// Light left after crossing the atmosphere from `o` towards `d`.
fn through(o: V, d: V, bm: f32) -> V {
    // the planet is in the way
    let b = o.dot(d);
    if b < 0.0 && o.dot(o) - b * b < RE * RE {
        return ZERO;
    }
    let len = shell(o, d, RA).max(0.0);
    let (mut a, mut m, mut z) = (0.0, 0.0, 0.0);
    let n = 12;
    for i in 0..n {
        let t = (i as f32 + 0.5) / n as f32;
        let p = o + d * (len * t * t);
        let dt = len * 2.0 * t / n as f32;
        let q = dens(p.len() - RE);
        a += q.0 * dt;
        m += q.1 * dt;
        z += q.2 * dt;
    }
    ext(BR * a + ONE * (bm * 1.1 * m) + BO * z)
}

impl Sky {
    pub fn new() -> Sky {
        Sky {
            horizon: v(0.75, 0.78, 0.82),
            zenith: v(0.25, 0.4, 0.7),
            ground: v(0.12, 0.12, 0.12),
            k: 1.0,
            lut: vec![],
            sun_dir: v(0.4, 0.8, 0.3).norm(),
            sun_col: ZERO,
            sun_cos: (0.5f32.to_radians()).cos(),
            plain: None,
            maps: None,
            amb: v(0.4, 0.45, 0.5),
            cover: 0.0,
            cloud_k: 1.0,
            seed: 0,
            night: false,
            glow: ZERO,
            stars: 0.0,
            cirrus: 0.0,
            fwd: v(1.0, 0.0, 0.0),
            side: v(0.0, 0.0, 1.0),
        }
    }

    /// See `set_atmosphere` in lib.rs for the layout.
    pub fn atmosphere(&mut self, p: &[f32]) {
        self.plain = None;
        self.maps = None;
        let sun = v(p[0], p[1], p[2]).norm();
        let (power, turb) = (p[3], p[4].clamp(1.0, 12.0));
        self.cover = p[5].clamp(0.0, 1.0);
        self.cloud_k = p[6].max(0.05);
        self.seed = p[7] as i32;
        self.night = p[8] > 0.5;
        self.glow = v(p[9], p[10], p[11]);
        self.sun_cos = p[15].clamp(0.05, 20.0).to_radians().cos();
        let tint = v(p[17], p[18], p[19]) * p[16];
        self.stars = p[20];
        self.cirrus = p[21].clamp(0.0, 1.0);
        self.sun_dir = sun;
        let flat = v(sun.x, 0.0, sun.z);
        self.fwd = if flat.len() > 1e-4 {
            flat.norm()
        } else {
            v(1.0, 0.0, 0.0)
        };
        self.side = self.fwd.cross(v(0.0, 1.0, 0.0));
        let bm = 3.0e-6 * turb;
        let o = v(0.0, RE + 300.0, 0.0);
        let over = smooth(0.7, 1.0, self.cover);
        let direct = through(o, sun, bm) * power;
        let g = 0.78f32;
        self.lut = vec![ZERO; AW * AH];
        let mut amb = ZERO;
        let mut wsum = 0.0;
        for y in 0..AH {
            let e = y as f32 / (AH - 1) as f32;
            let el = e * e * PI * 0.5;
            for x in 0..AW {
                let az = x as f32 / (AW - 1) as f32 * PI;
                let d = v(
                    el.cos() * az.cos(),
                    el.sin().max(0.002),
                    el.cos() * az.sin(),
                )
                .norm();
                let sl = v(sun.dot(self.fwd), sun.y, 0.0).norm();
                let len = shell(o, d, RA).max(0.0);
                let mu = d.dot(sl);
                let pr = 3.0 / (16.0 * PI) * (1.0 + mu * mu);
                let pm = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + mu * mu))
                    / ((2.0 + g * g) * (1.0 + g * g - 2.0 * g * mu).powf(1.5));
                let (mut sr, mut sm, mut ms) = (ZERO, ZERO, ZERO);
                let mut od = ZERO;
                let n = 20;
                for i in 0..n {
                    let t = (i as f32 + 0.5) / n as f32;
                    let q = o + d * (len * t * t);
                    let dt = len * 2.0 * t / n as f32;
                    let (a, m, z) = dens(q.len() - RE);
                    od = od + (BR * a + ONE * (bm * 1.1 * m) + BO * z) * dt;
                    let s = through(q, sl, bm).mul(ext(od));
                    sr = sr + s * (a * dt);
                    sm = sm + s * (m * dt);
                    // light that bounced more than once: smooth, and still there just after sunset
                    let up = smooth(-0.16, 0.25, sl.y);
                    ms = ms + ext(od).mul(BR * a + ONE * (bm * m)) * (dt * up * 0.065);
                }
                let mut c = (sr.mul(BR) * pr + ONE.mul(sm) * (bm * pm) + ms) * power;
                let l = c.lum();
                c = c.lerp(ONE * (l * 1.15 + power * 0.012 * over), over * 0.9);
                c = c.mul(tint);
                self.lut[y * AW + x] = c;
                let w = el.cos() * e;
                amb = amb + c * w;
                wsum += w;
            }
        }
        self.amb = amb * (1.0 / wsum.max(1e-6)) + self.glow * 0.15;
        self.sun_col = direct.mul(v(p[17], p[18], p[19])) * (1.0 - 0.96 * over);
        if self.night {
            self.sun_col = v(0.55, 0.68, 1.0) * (direct.lum() * (1.0 - 0.9 * over));
        }
        self.ground = v(p[12], p[13], p[14]).mul(self.amb + self.sun_col * (sun.y.max(0.0) / PI));
    }

    fn table(&self, d: V) -> V {
        let el = d.y.clamp(0.0, 1.0).asin() / (PI * 0.5);
        let y = el.sqrt() * (AH - 1) as f32;
        let (a, b) = (d.dot(self.fwd), d.dot(self.side));
        let x = b.abs().atan2(a) / PI * (AW - 1) as f32;
        let (xi, yi) = ((x as usize).min(AW - 2), (y as usize).min(AH - 2));
        let (fx, fy) = (x - xi as f32, y - yi as f32);
        let l = &self.lut;
        l[yi * AW + xi].lerp(l[yi * AW + xi + 1], fx).lerp(
            l[(yi + 1) * AW + xi].lerp(l[(yi + 1) * AW + xi + 1], fx),
            fy,
        )
    }

    /// `sharp` rays (camera, mirrors) see clouds, stars and the moon; blurry bounces read the table alone.
    pub fn color(&self, d: V, sharp: bool) -> V {
        if let Some(m) = &self.maps {
            return m[if sharp { 0 } else { 1 }].look(d);
        }
        if self.lut.is_empty() {
            let t = d.y;
            let c = if t >= 0.0 {
                self.horizon.lerp(self.zenith, t.powf(0.6))
            } else {
                self.horizon.lerp(self.ground, (-t * 3.0).min(1.0))
            };
            return c * self.k;
        }
        let glow = self.glow * (-(d.y.max(0.0)) * 5.5).exp();
        if d.y < 0.0 {
            let h = self.table(v(d.x, 0.0, d.z).norm()) + self.glow;
            return h.lerp(self.ground, smooth(0.0, 0.12, -d.y));
        }
        let mut c = self.table(d) + glow;
        if !sharp {
            return c;
        }
        if self.stars > 0.0 {
            let q = d * 210.0;
            let (x, y, z) = (q.x.floor(), q.y.floor(), q.z.floor());
            let h = hash3(x as i32, y as i32, z as i32);
            if h > 0.9965 {
                let r = (q - v(x + 0.5, y + 0.5, z + 0.5)).len();
                let b = (h - 0.9965) / 0.0035;
                c = c + v(0.9, 0.95, 1.0).lerp(v(1.0, 0.8, 0.6), hash3(z as i32, x as i32, 5))
                    * (self.stars * b * b * (1.0 - smooth(0.1, 0.5, r)) * smooth(0.0, 0.2, d.y));
            }
            let band = fbm3(d * 3.0 + v(3.0, 1.0, 0.0), 5)
                * (-(d.dot(v(0.5, 0.45, -0.74)) * 3.2).powi(2)).exp();
            c = c + v(0.6, 0.62, 0.8) * (band * band * self.stars * 0.05);
        }
        if d.dot(self.sun_dir) > self.sun_cos {
            c = c + if self.night {
                let r = (d - self.sun_dir) * (1.0 / (1.0 - self.sun_cos * self.sun_cos).sqrt());
                ONE * (self.sun_col.lum()
                    * 6.0
                    * (0.55 + 0.6 * fbm3(r * 2.2 + v(5.0, 5.0, 5.0), 4)))
            } else {
                self.sun_col * 30.0
            };
        }
        self.clouds(d, c)
    }

    fn clouds(&self, d: V, sky: V) -> V {
        let mut c = sky;
        if d.y < 0.004 {
            return c;
        }
        let sun = self.sun_col;
        let amb = self.amb * 1.25;
        let mu = d.dot(self.sun_dir);
        // far clouds sink into the haze at the horizon
        let fade = smooth(0.0, 0.14, d.y);
        if self.cirrus > 0.0 {
            let p = d * (1.0 / (d.y + 0.08));
            let warp = fbm2(p.x * 0.6, p.z * 0.6, 3, self.seed + 60) * 2.0;
            let f = fbm2(p.x * 0.7 + warp, p.z * 3.2 + warp * 1.5, 6, self.seed + 50);
            let a = smooth(0.5, 0.85, f) * self.cirrus * 0.6 * fade;
            c = c.lerp(sun * (0.13 + 0.25 * mu.max(0.0).powi(8)) + amb, a);
        }
        if self.cover > 0.0 {
            let k = self.cloud_k;
            let base = d * (1.0 / (d.y + 0.05));
            let at = |x: f32, z: f32| {
                let q = fbm2(x * 0.55 / k, z * 0.55 / k, 2, self.seed + 9);
                let f = fbm2(x * 1.5 / k + q, z * 1.5 / k, 7, self.seed);
                f * 0.72 + q * 0.28 - (0.72 - self.cover * 0.5)
            };
            let n = at(base.x, base.z);
            if n > 0.0 {
                let s = self.sun_dir;
                // two steps towards the sun give the clouds a lit side and a dark belly
                let q = 0.16 * k / (s.y.abs() + 0.35);
                let t1 = at(base.x + s.x * q, base.z + s.z * q).max(0.0);
                let t2 = at(base.x + s.x * q * 2.4, base.z + s.z * q * 2.4).max(0.0);
                let thick = n * 1.4 + t1 * 3.2 + t2 * 2.2;
                let lit = (-thick * 3.0).exp() * 0.75 + (-thick * 0.8).exp() * 0.25;
                let silver = (1.0 - smooth(0.0, 0.22, n)) * mu.max(0.0).powi(12) * 2.2;
                let col =
                    sun * (lit * 0.34 + silver * 0.3) + amb * (0.95 - 0.42 * smooth(0.0, 0.3, n));
                let a = smooth(0.0, 0.11, n) * fade;
                c = c.lerp(col, a);
            }
        }
        c
    }
}
