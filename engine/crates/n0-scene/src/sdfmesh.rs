//! SDF tree evaluator and the surface-nets core (sampling, vertex placement, quads) for single-chunk bakes.
//! Mirrors `src/sdf/eval.js` (compile) and `src/sdf/mesh.js` (core). The tree arrives flattened by JS as f64 records
//! (preorder, `STRIDE` per node). Arithmetic order follows the JS so results agree to f32 rounding.

pub const STRIDE: usize = 40;

// record layout
const KIND: usize = 0;
const MAT: usize = 1;
const NCH: usize = 2;
const K: usize = 3;
const FLAGS: usize = 4;
const POS: usize = 5;
const RT: usize = 8;
const IS: usize = 17;
const DSC: usize = 20;
const TW: usize = 21;
const BD: usize = 22;
const SH: usize = 23;
const NZ: usize = 24;
const P: usize = 27;
const BOXF: usize = 31;
const BOX: usize = 32;
const END: usize = 38;
// flag bits
const F_WRAP: u32 = 1;
const F_MX: u32 = 2;
const F_MY: u32 = 4;
const F_MZ: u32 = 8;
const F_RT: u32 = 16;
const F_NZ: u32 = 32;

pub struct Field<'a> {
    n: &'a [f64],
    pub evals: u64,
}

#[inline]
fn smin(a: f64, b: f64, k: f64) -> f64 {
    if k <= 0.0 {
        return a.min(b);
    }
    let h = (k - (a - b).abs()).max(0.0) / k;
    a.min(b) - h * h * k * 0.25
}
#[inline]
fn smax(a: f64, b: f64, k: f64) -> f64 {
    if k <= 0.0 {
        return a.max(b);
    }
    let h = (k - (a - b).abs()).max(0.0) / k;
    a.max(b) + h * h * k * 0.25
}

fn hash3(ix: i32, iy: i32, iz: i32, seed: i32) -> f64 {
    let mut h = (ix as u32).wrapping_mul(73856093)
        ^ (iy as u32).wrapping_mul(19349663)
        ^ (iz as u32).wrapping_mul(83492791)
        ^ (seed as u32).wrapping_mul(668265263);
    h = (h ^ (h >> 13)).wrapping_mul(1274126177);
    h ^= h >> 16;
    h as f64 / 4294967295.0 * 2.0 - 1.0
}
fn vnoise(x: f64, y: f64, z: f64, seed: i32) -> f64 {
    let (fx0, fy0, fz0) = (x.floor(), y.floor(), z.floor());
    let (ix, iy, iz) = (fx0 as i32, fy0 as i32, fz0 as i32);
    let (fx, fy, fz) = (x - fx0, y - fy0, z - fz0);
    let u = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0);
    let v = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0);
    let w = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0);
    let l = |a: f64, b: f64, t: f64| a + (b - a) * t;
    let h = |a, b, c| hash3(ix + a, iy + b, iz + c, seed);
    l(
        l(
            l(h(0, 0, 0), h(1, 0, 0), u),
            l(h(0, 1, 0), h(1, 1, 0), u),
            v,
        ),
        l(
            l(h(0, 0, 1), h(1, 0, 1), u),
            l(h(0, 1, 1), h(1, 1, 1), u),
            v,
        ),
        w,
    )
}

impl<'a> Field<'a> {
    pub fn new(nodes: &'a [f64]) -> Field<'a> {
        Field { n: nodes, evals: 0 }
    }
    /// Distance at a point; the winning material (or -1) goes to `m`.
    pub fn dist(&mut self, x: f64, y: f64, z: f64) -> f64 {
        if self.n.is_empty() {
            return 1e9;
        }
        let mut m = 0;
        self.eval(0, x, y, z, &mut m)
    }
    pub fn mat(&mut self, x: f64, y: f64, z: f64) -> i32 {
        if self.n.is_empty() {
            return 0;
        }
        let mut m = 0;
        self.eval(0, x, y, z, &mut m);
        m
    }

    fn eval(&self, idx: usize, x0: f64, y0: f64, z0: f64, ctx: &mut i32) -> f64 {
        let r = &self.n[idx * STRIDE..(idx + 1) * STRIDE];
        let flags = r[FLAGS] as u32;
        let (mut x, mut y, mut z) = (x0, y0, z0);
        let wrap = flags & F_WRAP != 0;
        if wrap {
            if flags & F_MX != 0 {
                x = x.abs();
            }
            if flags & F_MY != 0 {
                y = y.abs();
            }
            if flags & F_MZ != 0 {
                z = z.abs();
            }
            x -= r[POS];
            y -= r[POS + 1];
            z -= r[POS + 2];
            if flags & F_RT != 0 {
                let a = r[RT] * x + r[RT + 1] * y + r[RT + 2] * z;
                let b = r[RT + 3] * x + r[RT + 4] * y + r[RT + 5] * z;
                let c = r[RT + 6] * x + r[RT + 7] * y + r[RT + 8] * z;
                x = a;
                y = b;
                z = c;
            }
            x *= r[IS];
            y *= r[IS + 1];
            z *= r[IS + 2];
            let tw = r[TW];
            if tw != 0.0 {
                let a = tw * y;
                let (s, c) = a.sin_cos();
                let tx = c * x - s * z;
                z = s * x + c * z;
                x = tx;
            }
            let bd = r[BD];
            if bd != 0.0 {
                let a = bd * x;
                let (s, c) = a.sin_cos();
                let tx = c * x - s * y;
                y = s * x + c * y;
                x = tx;
            }
        }
        let kind = r[KIND] as u32;
        let mat = r[MAT];
        let mut d = if kind < 10 {
            *ctx = if mat < 0.0 { 0 } else { mat as i32 };
            let p = |i: usize| r[P + i];
            match kind {
                0 => (x * x + y * y + z * z).sqrt() - p(0),
                1 => {
                    let (qx, qy, qz) = (x.abs() - p(0), y.abs() - p(1), z.abs() - p(2));
                    hyp3(qx.max(0.0), qy.max(0.0), qz.max(0.0)) + qx.max(qy).max(qz).min(0.0)
                }
                2 => {
                    let (qx, qy, qz) = (x.abs() - p(1), y.abs() - p(2), z.abs() - p(3));
                    hyp3(qx.max(0.0), qy.max(0.0), qz.max(0.0)) + qx.max(qy).max(qz).min(0.0) - p(0)
                }
                3 => {
                    let cy = y - y.clamp(-p(0), p(0));
                    (x * x + cy * cy + z * z).sqrt() - p(1)
                }
                4 => {
                    let dx = x.hypot(z) - p(0);
                    let dy = y.abs() - p(1);
                    dx.max(dy).min(0.0) + dx.max(0.0).hypot(dy.max(0.0))
                }
                5 => {
                    let (rr, h, hh, l2) = (p(0), p(1), p(2), p(3));
                    let (lx, ly) = (-rr, h);
                    let px = x.hypot(z);
                    let py = y + hh;
                    let t = (((px - rr) * lx + py * ly) / l2).clamp(0.0, 1.0);
                    let ex = rr + lx * t - px;
                    let ey = ly * t - py;
                    let d = (ex * ex + ey * ey).sqrt();
                    let inside = py >= 0.0 && py <= h && px <= rr * (1.0 - py / h);
                    if inside {
                        -d.min(py)
                    } else {
                        d
                    }
                }
                6 => {
                    let q = x.hypot(z) - p(0);
                    q.hypot(y) - p(1)
                }
                _ => x * p(0) + y * p(1) + z * p(2) - p(3),
            }
        } else {
            let cnt = r[NCH] as usize;
            let k = r[K];
            let mut c = idx + 1;
            let mut d = self.eval(c, x, y, z, ctx);
            let mut m = *ctx;
            c = self.n[c * STRIDE + END] as usize;
            for _ in 1..cnt {
                let cr = &self.n[c * STRIDE..(c + 1) * STRIDE];
                if cr[BOXF] != 0.0 {
                    let b = &cr[BOX..BOX + 6];
                    let dx = (b[0] - x).max(0.0).max(x - b[3]);
                    let dy = (b[1] - y).max(0.0).max(y - b[4]);
                    let dz = (b[2] - z).max(0.0).max(z - b[5]);
                    let db = (dx * dx + dy * dy + dz * dz).sqrt();
                    if if kind == 10 { db > d + k } else { db >= k - d } {
                        c = cr[END] as usize;
                        continue;
                    }
                }
                let e = self.eval(c, x, y, z, ctx);
                let me = *ctx;
                c = cr[END] as usize;
                match kind {
                    10 => {
                        let pick = e < d;
                        d = smin(d, e, k);
                        if pick {
                            m = me;
                        }
                    }
                    11 => {
                        let ne = -e;
                        let pick = ne > d;
                        d = smax(d, ne, k);
                        if pick {
                            m = me;
                        }
                    }
                    _ => {
                        let pick = e > d;
                        d = smax(d, e, k);
                        if pick {
                            m = me;
                        }
                    }
                }
            }
            *ctx = if mat >= 0.0 { mat as i32 } else { m };
            d
        };
        if wrap {
            d *= r[DSC];
            let sh = r[SH];
            if sh != 0.0 {
                d = d.abs() - sh / 2.0;
            }
            if flags & F_NZ != 0 {
                d += r[NZ]
                    * vnoise(
                        x0 * r[NZ + 1],
                        y0 * r[NZ + 1],
                        z0 * r[NZ + 1],
                        r[NZ + 2] as i64 as i32,
                    );
            }
        }
        d
    }
}
#[inline]
fn hyp3(a: f64, b: f64, c: f64) -> f64 {
    (a * a + b * b + c * c).sqrt()
}

fn gradient(f: &mut Field, x: f64, y: f64, z: f64, e: f64) -> [f64; 3] {
    let gx = f.dist(x + e, y, z) - f.dist(x - e, y, z);
    let gy = f.dist(x, y + e, z) - f.dist(x, y - e, z);
    let gz = f.dist(x, y, z + e) - f.dist(x, y, z - e);
    let l = hyp3(gx, gy, gz);
    let l = if l == 0.0 { 1.0 } else { l };
    [gx / l, gy / l, gz / l]
}

const CORNER: [[usize; 3]; 8] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
];
const EDGES: [[usize; 2]; 12] = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
];

pub struct MeshOut {
    pub p: Vec<f32>,
    pub tris: Vec<u32>,
    pub evals: u64,
}

/// One box of cells (the whole bake when it is not chunked). `n` is the cell count per axis (padding included), `o` the lattice origin.
/// Returns None when the vertex limit is exceeded (JS then raises its own LimitError).
pub fn core(
    nodes: &[f64],
    o: [f64; 3],
    n: [usize; 3],
    h: f64,
    lp: f64,
    sharp: bool,
    refine: u32,
    max_verts: usize,
) -> Option<MeshOut> {
    let mut f = Field::new(nodes);
    let cd = [n[0] + 1, n[1] + 1, n[2] + 1];
    let samples = cd[0] * cd[1] * cd[2];
    let mut d = vec![0f32; samples];
    let mut exact = vec![0u8; samples];
    let sidx = |x: usize, y: usize, z: usize| x + cd[0] * (y + cd[1] * z);
    let mut evals = 0u64;
    const B: usize = 4;
    let mut bz = 0;
    while bz < cd[2] {
        let mut by = 0;
        while by < cd[1] {
            let mut bx = 0;
            while bx < cd[0] {
                let (ex, ey, ez) = (
                    (bx + B).min(cd[0]),
                    (by + B).min(cd[1]),
                    (bz + B).min(cd[2]),
                );
                let dc = f.dist(
                    o[0] + (bx + ex - 1) as f64 / 2.0 * h,
                    o[1] + (by + ey - 1) as f64 / 2.0 * h,
                    o[2] + (bz + ez - 1) as f64 / 2.0 * h,
                );
                evals += 1;
                let half = 0.5
                    * h
                    * hyp3(
                        (ex - bx) as f64 - 1.0,
                        (ey - by) as f64 - 1.0,
                        (ez - bz) as f64 - 1.0,
                    );
                let far = dc.abs() > lp * half + 1e-9;
                for z in bz..ez {
                    for y in by..ey {
                        for x in bx..ex {
                            let i = sidx(x, y, z);
                            if far {
                                d[i] = dc as f32;
                            } else {
                                d[i] = f.dist(
                                    o[0] + x as f64 * h,
                                    o[1] + y as f64 * h,
                                    o[2] + z as f64 * h,
                                ) as f32;
                                exact[i] = 1;
                                evals += 1;
                            }
                        }
                    }
                }
                bx += B;
            }
            by += B;
        }
        bz += B;
    }
    let cidx = |x: usize, y: usize, z: usize| x + n[0] * (y + n[1] * z);
    let mut cell = vec![-1i32; n[0] * n[1] * n[2]];
    let mut pos: Vec<f64> = Vec::new();
    let mut cell_of: Vec<[usize; 3]> = Vec::new();
    let mut feat_of: Vec<bool> = Vec::new();
    let mut c8 = [0f32; 8];
    for z in 0..n[2] {
        for y in 0..n[1] {
            for x in 0..n[0] {
                let mut mask = 0u32;
                for c in 0..8 {
                    let v = d[sidx(x + CORNER[c][0], y + CORNER[c][1], z + CORNER[c][2])];
                    c8[c] = v;
                    if v < 0.0 {
                        mask |= 1 << c;
                    }
                }
                if mask == 0 || mask == 255 {
                    continue;
                }
                for c in 0..8 {
                    let (xx, yy, zz) = (x + CORNER[c][0], y + CORNER[c][1], z + CORNER[c][2]);
                    let i = sidx(xx, yy, zz);
                    if exact[i] == 0 {
                        d[i] = f.dist(
                            o[0] + xx as f64 * h,
                            o[1] + yy as f64 * h,
                            o[2] + zz as f64 * h,
                        ) as f32;
                        exact[i] = 1;
                        c8[c] = d[i];
                        evals += 1;
                    }
                }
                let (mut sx, mut sy, mut sz, mut cnt) = (0f64, 0f64, 0f64, 0u32);
                let mut hp: Vec<f64> = Vec::new();
                for e in EDGES.iter() {
                    let (va, vb) = (c8[e[0]], c8[e[1]]);
                    if (va < 0.0) == (vb < 0.0) {
                        continue;
                    }
                    let t = va as f64 / (va as f64 - vb as f64);
                    let (a, b) = (CORNER[e[0]], CORNER[e[1]]);
                    let cx = a[0] as f64 + (b[0] as f64 - a[0] as f64) * t;
                    let cy = a[1] as f64 + (b[1] as f64 - a[1] as f64) * t;
                    let cz = a[2] as f64 + (b[2] as f64 - a[2] as f64) * t;
                    sx += cx;
                    sy += cy;
                    sz += cz;
                    cnt += 1;
                    if sharp {
                        hp.push(o[0] + (x as f64 + cx) * h);
                        hp.push(o[1] + (y as f64 + cy) * h);
                        hp.push(o[2] + (z as f64 + cz) * h);
                    }
                }
                let cn = cnt as f64;
                let (mut vx, mut vy, mut vz) = (
                    o[0] + (x as f64 + sx / cn) * h,
                    o[1] + (y as f64 + sy / cn) * h,
                    o[2] + (z as f64 + sz / cn) * h,
                );
                let mut feat = false;
                if sharp && cnt >= 3 {
                    let mut nn: Vec<[f64; 3]> = Vec::new();
                    let mut min_dot = 1f64;
                    for i in (0..hp.len()).step_by(3) {
                        let g = gradient(&mut f, hp[i], hp[i + 1], hp[i + 2], h * 0.2);
                        evals += 6;
                        for q in &nn {
                            min_dot = min_dot.min(q[0] * g[0] + q[1] * g[1] + q[2] * g[2]);
                        }
                        nn.push(g);
                    }
                    if min_dot < 0.94 {
                        let (mu, m0) = (0.04, [vx, vy, vz]);
                        let (
                            mut a00,
                            mut a01,
                            mut a02,
                            mut a11,
                            mut a12,
                            mut a22,
                            mut r0,
                            mut r1,
                            mut r2,
                        ) = (mu, 0f64, 0f64, mu, 0f64, mu, 0f64, 0f64, 0f64);
                        for (i, g) in nn.iter().enumerate() {
                            let k = i * 3;
                            let dd = g[0] * (hp[k] - m0[0])
                                + g[1] * (hp[k + 1] - m0[1])
                                + g[2] * (hp[k + 2] - m0[2]);
                            a00 += g[0] * g[0];
                            a01 += g[0] * g[1];
                            a02 += g[0] * g[2];
                            a11 += g[1] * g[1];
                            a12 += g[1] * g[2];
                            a22 += g[2] * g[2];
                            r0 += g[0] * dd;
                            r1 += g[1] * dd;
                            r2 += g[2] * dd;
                        }
                        let det = a00 * (a11 * a22 - a12 * a12) - a01 * (a01 * a22 - a12 * a02)
                            + a02 * (a01 * a12 - a11 * a02);
                        if det.abs() > 1e-12 {
                            let i00 = (a11 * a22 - a12 * a12) / det;
                            let i01 = (a02 * a12 - a01 * a22) / det;
                            let i02 = (a01 * a12 - a02 * a11) / det;
                            let i11 = (a00 * a22 - a02 * a02) / det;
                            let i12 = (a01 * a02 - a00 * a12) / det;
                            let i22 = (a00 * a11 - a01 * a01) / det;
                            let dx = i00 * r0 + i01 * r1 + i02 * r2;
                            let dy = i01 * r0 + i11 * r1 + i12 * r2;
                            let dz = i02 * r0 + i12 * r1 + i22 * r2;
                            let e = h * 0.02;
                            let cl = |v: f64, c0: usize, ax: usize| {
                                (o[ax] + (c0 + 1) as f64 * h - e)
                                    .min((o[ax] + c0 as f64 * h + e).max(v))
                            };
                            let (nx, ny, nz) = (
                                cl(m0[0] + dx, x, 0),
                                cl(m0[1] + dy, y, 1),
                                cl(m0[2] + dz, z, 2),
                            );
                            if (nx + ny + nz).is_finite() {
                                vx = nx;
                                vy = ny;
                                vz = nz;
                                feat = true;
                            }
                        }
                    }
                }
                cell[cidx(x, y, z)] = (pos.len() / 3) as i32;
                cell_of.push([x, y, z]);
                feat_of.push(feat);
                pos.extend_from_slice(&[vx, vy, vz]);
                if pos.len() / 3 > max_verts {
                    return None;
                }
            }
        }
    }
    let mut pf: Vec<f32> = pos.iter().map(|&v| v as f32).collect();
    for _ in 0..refine {
        for i in (0..pf.len()).step_by(3) {
            let vi = i / 3;
            if feat_of[vi] {
                continue;
            }
            let (x, y, z) = (pf[i] as f64, pf[i + 1] as f64, pf[i + 2] as f64);
            let dd = f.dist(x, y, z);
            let g = gradient(&mut f, x, y, z, h * 0.25);
            evals += 7;
            let sg = if dd > 0.0 {
                1.0
            } else if dd < 0.0 {
                -1.0
            } else {
                0.0
            };
            let m = (dd.abs().min(h * 0.75)) * sg;
            let e = h * 0.02;
            let c = cell_of[vi];
            let lo = [o[0], o[1], o[2]];
            let mv = |a: usize, g1: f64| {
                (lo[a] + (c[a] + 1) as f64 * h - e).min((lo[a] + c[a] as f64 * h + e).max(g1))
            };
            pf[i] = mv(0, x - g[0] * m) as f32;
            pf[i + 1] = mv(1, y - g[1] * m) as f32;
            pf[i + 2] = mv(2, z - g[2] * m) as f32;
        }
    }
    let mut tris: Vec<u32> = Vec::new();
    for z in 0..=n[2] {
        for y in 0..=n[1] {
            for x in 0..=n[0] {
                let here = d[sidx(x, y, z)] < 0.0;
                let p = [x, y, z];
                for a in 0..3 {
                    let (u, v) = ((a + 1) % 3, (a + 2) % 3);
                    if p[a] >= n[a] || p[u] < 1 || p[v] < 1 || p[u] >= n[u] || p[v] >= n[v] {
                        continue;
                    }
                    let mut q = p;
                    q[a] += 1;
                    if here == (d[sidx(q[0], q[1], q[2])] < 0.0) {
                        continue;
                    }
                    let mut c = [p, p, p, p];
                    c[0][u] -= 1;
                    c[0][v] -= 1;
                    c[1][v] -= 1;
                    c[3][u] -= 1;
                    let id: Vec<i32> = c.iter().map(|cc| cell[cidx(cc[0], cc[1], cc[2])]).collect();
                    if id.iter().any(|&i| i < 0) {
                        continue;
                    }
                    let w: [u32; 4] = if here {
                        [id[0] as u32, id[1] as u32, id[2] as u32, id[3] as u32]
                    } else {
                        [id[0] as u32, id[3] as u32, id[2] as u32, id[1] as u32]
                    };
                    let dist2 = |i: usize, j: usize| {
                        let (a, b) = (w[i] as usize * 3, w[j] as usize * 3);
                        let (dx, dy, dz) = (
                            (pf[a] - pf[b]) as f64,
                            (pf[a + 1] - pf[b + 1]) as f64,
                            (pf[a + 2] - pf[b + 2]) as f64,
                        );
                        dx * dx + dy * dy + dz * dz
                    };
                    // JS evaluates the squared differences in f64 from f32 values: same here
                    if dist2(0, 2) <= dist2(1, 3) {
                        tris.extend_from_slice(&[w[0], w[1], w[2], w[0], w[2], w[3]]);
                    } else {
                        tris.extend_from_slice(&[w[0], w[1], w[3], w[1], w[2], w[3]]);
                    }
                }
            }
        }
    }
    Some(MeshOut { p: pf, tris, evals })
}
