//! Vectors, small helpers and hash noise.

#[derive(Clone, Copy, Default, Debug)]
pub struct V {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}
pub const fn v(x: f32, y: f32, z: f32) -> V {
    V { x, y, z }
}
impl V {
    pub fn dot(self, o: V) -> f32 {
        self.x * o.x + self.y * o.y + self.z * o.z
    }
    pub fn cross(self, o: V) -> V {
        v(
            self.y * o.z - self.z * o.y,
            self.z * o.x - self.x * o.z,
            self.x * o.y - self.y * o.x,
        )
    }
    pub fn len(self) -> f32 {
        self.dot(self).sqrt()
    }
    pub fn norm(self) -> V {
        let l = self.len();
        if l > 1e-20 {
            self * (1.0 / l)
        } else {
            v(0.0, 1.0, 0.0)
        }
    }
    pub fn mul(self, o: V) -> V {
        v(self.x * o.x, self.y * o.y, self.z * o.z)
    }
    pub fn lum(self) -> f32 {
        0.2126 * self.x + 0.7152 * self.y + 0.0722 * self.z
    }
    pub fn max_c(self) -> f32 {
        self.x.max(self.y).max(self.z)
    }
    pub fn axis(self, a: usize) -> f32 {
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

impl V {
    pub fn min1(self) -> V {
        v(self.x.min(1.0), self.y.min(1.0), self.z.min(1.0))
    }
    pub fn lerp(self, o: V, k: f32) -> V {
        self * (1.0 - k) + o * k
    }
    pub fn vmin(self, o: V) -> V {
        v(self.x.min(o.x), self.y.min(o.y), self.z.min(o.z))
    }
    pub fn vmax(self, o: V) -> V {
        v(self.x.max(o.x), self.y.max(o.y), self.z.max(o.z))
    }
}
pub const ZERO: V = v(0.0, 0.0, 0.0);
pub const ONE: V = v(1.0, 1.0, 1.0);

/// 3x4 affine matrix, rows.
#[derive(Clone, Copy, Debug)]
pub struct M34(pub [f32; 12]);
impl M34 {
    /// From 12 floats in column order: x axis, y axis, z axis, translation.
    pub fn from_cols(c: &[f32]) -> M34 {
        M34([
            c[0], c[3], c[6], c[9], c[1], c[4], c[7], c[10], c[2], c[5], c[8], c[11],
        ])
    }
    pub fn point(&self, p: V) -> V {
        let m = &self.0;
        v(
            m[0] * p.x + m[1] * p.y + m[2] * p.z + m[3],
            m[4] * p.x + m[5] * p.y + m[6] * p.z + m[7],
            m[8] * p.x + m[9] * p.y + m[10] * p.z + m[11],
        )
    }
    pub fn dir(&self, p: V) -> V {
        let m = &self.0;
        v(
            m[0] * p.x + m[1] * p.y + m[2] * p.z,
            m[4] * p.x + m[5] * p.y + m[6] * p.z,
            m[8] * p.x + m[9] * p.y + m[10] * p.z,
        )
    }
    /// Multiplies by the transpose: with the inverse matrix this carries normals to the world.
    pub fn dir_t(&self, p: V) -> V {
        let m = &self.0;
        v(
            m[0] * p.x + m[4] * p.y + m[8] * p.z,
            m[1] * p.x + m[5] * p.y + m[9] * p.z,
            m[2] * p.x + m[6] * p.y + m[10] * p.z,
        )
    }
    pub fn inverse(&self) -> M34 {
        let m = &self.0;
        let (a, b, c) = (
            v(m[0], m[4], m[8]),
            v(m[1], m[5], m[9]),
            v(m[2], m[6], m[10]),
        );
        let det = a.dot(b.cross(c));
        let k = if det.abs() > 1e-20 { 1.0 / det } else { 0.0 };
        let (r0, r1, r2) = (b.cross(c) * k, c.cross(a) * k, a.cross(b) * k);
        let t = v(m[3], m[7], m[11]);
        M34([
            r0.x,
            r0.y,
            r0.z,
            -r0.dot(t),
            r1.x,
            r1.y,
            r1.z,
            -r1.dot(t),
            r2.x,
            r2.y,
            r2.z,
            -r2.dot(t),
        ])
    }
}

pub fn smooth(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
pub fn mix(a: f32, b: f32, k: f32) -> f32 {
    a + (b - a) * k
}
pub fn hash_u(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^ (x >> 16)
}
fn cell(x: i32, y: i32, z: i32) -> u32 {
    hash_u(
        (x as u32).wrapping_mul(0x8da6_b343)
            ^ (y as u32).wrapping_mul(0xd816_3841)
            ^ (z as u32).wrapping_mul(0xcb1a_b31f),
    )
}
/// 0..1 for a grid cell.
pub fn hash3(x: i32, y: i32, z: i32) -> f32 {
    (cell(x, y, z) >> 8) as f32 / 16_777_216.0
}
fn fl(x: f32) -> (i32, f32) {
    let f = x.floor();
    (f as i32, x - f)
}
/// Smooth value noise, 0..1.
pub fn n2(x: f32, y: f32, seed: i32) -> f32 {
    let ((xi, xf), (yi, yf)) = (fl(x), fl(y));
    let (u, w) = (xf * xf * (3.0 - 2.0 * xf), yf * yf * (3.0 - 2.0 * yf));
    mix(
        mix(hash3(xi, yi, seed), hash3(xi + 1, yi, seed), u),
        mix(hash3(xi, yi + 1, seed), hash3(xi + 1, yi + 1, seed), u),
        w,
    )
}
pub fn n3(p: V) -> f32 {
    let ((xi, xf), (yi, yf), (zi, zf)) = (fl(p.x), fl(p.y), fl(p.z));
    let s = |t: f32| t * t * (3.0 - 2.0 * t);
    let (u, w, q) = (s(xf), s(yf), s(zf));
    let f = |z: i32| {
        mix(
            mix(hash3(xi, yi, z), hash3(xi + 1, yi, z), u),
            mix(hash3(xi, yi + 1, z), hash3(xi + 1, yi + 1, z), u),
            w,
        )
    };
    mix(f(zi), f(zi + 1), q)
}
/// Layered noise, about 0..1 with a mean of 0.5.
pub fn fbm2(mut x: f32, mut y: f32, oct: u32, seed: i32) -> f32 {
    let (mut a, mut s, mut n) = (0.5, 0.0, 0.0);
    for i in 0..oct {
        s += a * n2(x, y, seed + i as i32);
        n += a;
        a *= 0.5;
        (x, y) = (1.6 * x + 1.2 * y + 3.1, -1.2 * x + 1.6 * y + 7.7);
    }
    s / n
}
pub fn fbm3(mut p: V, oct: u32) -> f32 {
    let (mut a, mut s, mut n) = (0.5, 0.0, 0.0);
    for _ in 0..oct {
        s += a * n3(p);
        n += a;
        a *= 0.5;
        p = v(
            1.6 * p.x + 1.2 * p.z + 3.1,
            p.y * 2.03 + 1.7,
            -1.2 * p.x + 1.6 * p.z + 7.7,
        );
    }
    s / n
}
/// Cellular noise: nearest distance, second distance and an id 0..1 for the cell.
pub fn vor2(x: f32, y: f32, seed: i32) -> (f32, f32, f32) {
    let ((xi, xf), (yi, yf)) = (fl(x), fl(y));
    let (mut d1, mut d2, mut id) = (9.0f32, 9.0f32, 0.0);
    for j in -1..=1 {
        for i in -1..=1 {
            let c = cell(xi + i, yi + j, seed);
            let (a, b) = ((c & 0xffff) as f32 / 65536.0, (c >> 16) as f32 / 65536.0);
            let (dx, dy) = (i as f32 + a - xf, j as f32 + b - yf);
            let d = dx * dx + dy * dy;
            if d < d1 {
                d2 = d1;
                d1 = d;
                id = hash3(xi + i, yi + j, seed + 91);
            } else if d < d2 {
                d2 = d;
            }
        }
    }
    (d1.sqrt(), d2.sqrt(), id)
}
