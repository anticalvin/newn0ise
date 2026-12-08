//! `mulberry32` and seeded gradient noise, ported 1:1 from `src/core/util.js` so a seed produces the same world in JS and Rust.
use crate::scalar::lerp;

pub struct Mulberry32(u32);
impl Mulberry32 {
    pub fn new(seed: i32) -> Self {
        Self(seed as u32)
    }
    /// Next value in [0, 1).
    #[inline]
    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6D2B79F5);
        let a = self.0;
        let mut t = (a ^ (a >> 15)).wrapping_mul(1 | a);
        t = t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t)) ^ t;
        ((t ^ (t >> 14)) as f64) / 4294967296.0
    }
}

pub struct Noise {
    p: [u8; 512],
    g: [[f64; 2]; 256],
}
impl Noise {
    pub fn new(seed: i32) -> Self {
        let mut rnd = Mulberry32::new(seed);
        let mut perm: [u8; 256] = core::array::from_fn(|i| i as u8);
        for i in (1..256usize).rev() {
            let j = (rnd.next() * (i + 1) as f64).floor() as usize;
            perm.swap(i, j);
        }
        let mut p = [0u8; 512];
        for i in 0..512 {
            p[i] = perm[i & 255];
        }
        let g = core::array::from_fn(|_| {
            let a = rnd.next() * 6.2831853;
            [a.cos(), a.sin()]
        });
        Self { p, g }
    }
    #[inline]
    fn fade(t: f64) -> f64 {
        t * t * t * (t * (t * 6.0 - 15.0) + 10.0)
    }
    #[inline]
    fn grad(&self, x: usize, y: usize, i: usize, j: usize, dx: f64, dy: f64) -> f64 {
        let v = self.g[self.p[self.p[x + i] as usize + y + j] as usize];
        v[0] * dx + v[1] * dy
    }
    pub fn n2(&self, x: f64, y: f64) -> f64 {
        let (xi, yi) = (x.floor(), y.floor());
        let (xf, yf) = (x - xi, y - yi);
        let (xx, yy) = (
            ((xi as i64) as i32 & 255) as usize,
            ((yi as i64) as i32 & 255) as usize,
        );
        let (u, v) = (Self::fade(xf), Self::fade(yf));
        lerp(
            lerp(
                self.grad(xx, yy, 0, 0, xf, yf),
                self.grad(xx, yy, 1, 0, xf - 1.0, yf),
                u,
            ),
            lerp(
                self.grad(xx, yy, 0, 1, xf, yf - 1.0),
                self.grad(xx, yy, 1, 1, xf - 1.0, yf - 1.0),
                u,
            ),
            v,
        ) * 1.4142
    }
    pub fn fbm(&self, x: f64, y: f64, octaves: u32) -> f64 {
        let (mut a, mut f, mut s, mut n) = (1.0, 1.0, 0.0, 0.0);
        for _ in 0..octaves {
            s += a * self.n2(x * f, y * f);
            n += a;
            a *= 0.5;
            f *= 2.0;
        }
        s / n
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rng_in_range_and_deterministic() {
        let (mut a, mut b) = (Mulberry32::new(101), Mulberry32::new(101));
        for _ in 0..1000 {
            let v = a.next();
            assert!((0.0..1.0).contains(&v));
            assert_eq!(v, b.next());
        }
    }
    #[test]
    fn noise_bounded() {
        let n = Noise::new(7);
        for i in 0..500 {
            let v = n.fbm(i as f64 * 0.37, i as f64 * 0.11 - 40.0, 4);
            assert!(v.abs() < 1.5);
        }
    }
}
