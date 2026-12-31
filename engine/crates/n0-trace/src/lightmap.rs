//! Light arriving at chosen points instead of pixels: lightmaps and light probes for real-time scenes.
//! Native only (`examples/bake_light.rs`, driven by `tools/room-bake.mjs`); the browser build does not carry it.
use crate::math::*;
use crate::sampler::Rng;
use crate::*;

impl Tracer {
    fn lit_ray(&self, o: V, d: V, rng: &mut Rng) -> V {
        // lamps are aimed at separately, so a stray ray that lands on one must not count it twice
        if let Some(h) = self.intersect(o, d, f32::MAX, 0.0) {
            if self.mats[self.tm[h.tri] as usize].is_lamp() {
                return ZERO;
            }
        }
        clamp_to(self.radiance(o, d, 0.0, rng).c, self.clamp)
    }

    /// One lamp chosen for this point: direction towards it and the light it sends, shadows included.
    fn lamp_ray(&self, p: V, n: Option<V>, rng: &mut Rng) -> Option<(V, V)> {
        let (l, d, e) = self.pick_lamp(p, rng, |l, e| {
            e.lum() * n.map_or(1.0, |n| l.dot(n).max(0.0))
        })?;
        let vis = self.visible(p + l * 1e-3, l, d - 4e-3, 0.0, ALL);
        Some((l, e.mul(vis)))
    }

    /// Irradiance (rgb) at a surface point. Without `direct` the first throw of the lamps is left out, for lamps that are
    /// also drawn live with a shadow map.
    pub fn irradiance(&self, p: V3, n: V3, spp: u32, seed: u32, direct: bool) -> V3 {
        let (p, n) = (v(p[0], p[1], p[2]), v(n[0], n[1], n[2]));
        let (t1, t2) = basis(n);
        let o = p + n * 1.5e-3;
        let mut sum = ZERO;
        for s in 0..spp {
            let mut rng = Rng::at(seed, 0, s);
            let (a, b, c) = cosine(&mut rng);
            let d = (t1 * a + t2 * b + n * c).norm();
            sum = sum + self.lit_ray(o, d, &mut rng) * PI;
            if !direct {
                continue;
            }
            if let Some((l, e)) = self.lamp_ray(o, Some(n), &mut rng) {
                sum = sum + e * l.dot(n).max(0.0);
            }
        }
        let e = sum * (1.0 / spp as f32);
        [e.x, e.y, e.z]
    }

    /// Light at a point in the air: a quarter of its total (rgb) and half its first moment weighted by brightness (xyz),
    /// so that irradiance towards `n` is close to `total + rgb-of-total * moment.n / lum`.
    pub fn probe(&self, p: V3, spp: u32, seed: u32, direct: bool) -> [f32; 6] {
        let p = v(p[0], p[1], p[2]);
        let (mut c0, mut c1) = (ZERO, ZERO);
        for s in 0..spp {
            let mut rng = Rng::at(seed, 0, s);
            let (u, w) = rng.f2();
            let (z, a) = (1.0 - 2.0 * u, 2.0 * PI * w);
            let r = (1.0 - z * z).max(0.0).sqrt();
            let d = v(r * a.cos(), z, r * a.sin());
            let l = self.lit_ray(p, d, &mut rng) * (4.0 * PI);
            c0 = c0 + l;
            c1 = c1 + d * l.lum();
            if !direct {
                continue;
            }
            if let Some((d, e)) = self.lamp_ray(p, None, &mut rng) {
                c0 = c0 + e;
                c1 = c1 + d * e.lum();
            }
        }
        let k = 1.0 / spp as f32;
        let (a, b) = (c0 * (0.25 * k), c1 * (0.5 * k));
        [a.x, a.y, a.z, b.x, b.y, b.z]
    }

    /// Share of directions that meet the inside of something: near 1 means the point is buried.
    pub fn buried(&self, p: V3, n: Option<V3>) -> f32 {
        let p = v(p[0], p[1], p[2]);
        let mut back = 0;
        let count = 48;
        for s in 0..count {
            let mut rng = Rng::at(77, 0, s);
            let d = if let Some(n) = n {
                let n = v(n[0], n[1], n[2]);
                let (t1, t2) = basis(n);
                let (a, b, c) = cosine(&mut rng);
                (t1 * a + t2 * b + n * c).norm()
            } else {
                let (u, w) = rng.f2();
                let (z, a) = (1.0 - 2.0 * u, 2.0 * PI * w);
                let r = (1.0 - z * z).max(0.0).sqrt();
                v(r * a.cos(), z, r * a.sin())
            };
            if let Some(h) = self.intersect(p + d * 1.5e-3, d, f32::MAX, 0.0) {
                let i = h.tri * 3;
                let g = (self.p[i + 1] - self.p[i]).cross(self.p[i + 2] - self.p[i]);
                if g.dot(d) > 0.0 {
                    back += 1;
                }
            }
        }
        back as f32 / count as f32
    }
}
/// A point or direction as plain numbers.
pub type V3 = [f32; 3];
