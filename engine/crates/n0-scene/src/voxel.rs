//! Sparse SDF voxel world (M2): the near, editable part of the hybrid terrain. Signed distance on a lattice (negative inside rock),
//! 16^3 samples per chunk, chunks created lazily from a deterministic base field. CSG brushes (add, subtract, smooth, paint) edit samples and
//! report the dirty chunks; a chunk is meshed on demand with surface nets and seamless borders (every chunk reads one sample into its neighbours,
//! the quad for an edge is owned by the chunk holding the edge's low corner). Saves are sparse deltas against the base field.
//! Honest limits: one level of detail (no Transvoxel seams yet), meshing runs on the calling thread.
use n0_math::noise::Noise;
use std::collections::{HashMap, HashSet};

pub const N: i32 = 16;
const NU: usize = N as usize;
type Key = [i32; 3];

/// The field a chunk starts from: rolling ground (`level + amp * fbm`), solid below. Plain data, saved with the world.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Base {
    pub seed: i32,
    pub level: f64,
    pub amp: f64,
    pub freq: f64,
}
impl Default for Base {
    fn default() -> Self {
        Base {
            seed: 1,
            level: 0.0,
            amp: 4.0,
            freq: 0.05,
        }
    }
}

struct Chunk {
    d: Vec<f32>,
    m: Vec<u8>,
    edited: bool,
}
#[derive(Default)]
pub struct Mesh {
    pub pos: Vec<f32>,
    pub nrm: Vec<f32>,
    pub mat: Vec<u8>,
    pub idx: Vec<u32>,
}

pub struct VoxelWorld {
    pub h: f64,
    pub base: Base,
    noise: Noise,
    chunks: HashMap<Key, Chunk>,
    dirty: HashSet<Key>,
}

#[inline]
fn smin(a: f64, b: f64, k: f64) -> f64 {
    if k <= 0.0 {
        return a.min(b);
    }
    let h = (0.5 + 0.5 * (b - a) / k).clamp(0.0, 1.0);
    b + (a - b) * h - k * h * (1.0 - h)
}
#[inline]
fn smax(a: f64, b: f64, k: f64) -> f64 {
    -smin(-a, -b, k)
}
#[inline]
fn split(v: i32) -> (i32, usize) {
    (v.div_euclid(N), v.rem_euclid(N) as usize)
}
#[inline]
fn at(x: usize, y: usize, z: usize) -> usize {
    (z * NU + y) * NU + x
}

/// Brush shapes: 0 sphere (a, r), 1 box (centre a, half extent r), 2 capsule (a to b, radius r: tunnels).
pub fn shape_dist(shape: u8, a: [f64; 3], b: [f64; 3], r: f64, p: [f64; 3]) -> f64 {
    let d = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    match shape {
        1 => {
            let q = [d[0].abs() - r, d[1].abs() - r, d[2].abs() - r];
            let o = (q[0].max(0.0).powi(2) + q[1].max(0.0).powi(2) + q[2].max(0.0).powi(2)).sqrt();
            o + q[0].max(q[1]).max(q[2]).min(0.0)
        }
        2 => {
            let ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            let l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
            let t = if l2 > 0.0 {
                ((d[0] * ab[0] + d[1] * ab[1] + d[2] * ab[2]) / l2).clamp(0.0, 1.0)
            } else {
                0.0
            };
            ((d[0] - ab[0] * t).powi(2) + (d[1] - ab[1] * t).powi(2) + (d[2] - ab[2] * t).powi(2))
                .sqrt()
                - r
        }
        _ => (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt() - r,
    }
}

impl VoxelWorld {
    pub fn new(base: Base, h: f64) -> Self {
        VoxelWorld {
            h,
            base,
            noise: Noise::new(base.seed),
            chunks: HashMap::new(),
            dirty: HashSet::new(),
        }
    }
    pub fn set_base(&mut self, base: Base) {
        self.base = base;
        self.noise = Noise::new(base.seed);
    }
    pub fn chunk_count(&self) -> usize {
        self.chunks.len()
    }
    pub fn edited_count(&self) -> usize {
        self.chunks.values().filter(|c| c.edited).count()
    }

    fn ground(&self, x: f64, z: f64) -> f64 {
        self.base.level + self.base.amp * self.noise.fbm(x * self.base.freq, z * self.base.freq, 4)
    }
    /// Far field: the base ground height on an n x n grid (row = z) starting at (x0, z0) with `step` metres between samples. Ignores edits (the far field is what the voxel ring was cut from).
    pub fn far_heights(&self, x0: f64, z0: f64, step: f64, n: usize, out: &mut Vec<f32>) {
        out.clear();
        out.reserve(n * n);
        for j in 0..n {
            for i in 0..n {
                out.push(self.ground(x0 + i as f64 * step, z0 + j as f64 * step) as f32);
            }
        }
    }
    /// Base field at a lattice point: height above the ground (world units, negative = solid) and material by depth (0 grass, 1 soil, 2 rock).
    fn gen(&self, ix: i32, iy: i32, iz: i32) -> (f32, u8) {
        let (x, y, z) = (ix as f64 * self.h, iy as f64 * self.h, iz as f64 * self.h);
        let d = y - self.ground(x, z);
        (
            d as f32,
            if d > -0.6 {
                0
            } else if d > -2.5 {
                1
            } else {
                2
            },
        )
    }
    /// Sample (distance, material); a missing chunk answers from the base field without being created.
    pub fn sample(&self, ix: i32, iy: i32, iz: i32) -> (f32, u8) {
        let (cx, lx) = split(ix);
        let (cy, ly) = split(iy);
        let (cz, lz) = split(iz);
        match self.chunks.get(&[cx, cy, cz]) {
            Some(c) => {
                let i = at(lx, ly, lz);
                (c.d[i], c.m[i])
            }
            None => self.gen(ix, iy, iz),
        }
    }
    #[allow(clippy::map_entry)] // the entry API would borrow self.chunks while self.gen() needs &self
    fn chunk_mut(&mut self, k: Key) -> &mut Chunk {
        if !self.chunks.contains_key(&k) {
            let mut d = Vec::with_capacity(NU * NU * NU);
            let mut m = Vec::with_capacity(NU * NU * NU);
            for z in 0..N {
                for y in 0..N {
                    for x in 0..N {
                        let (a, b) = self.gen(k[0] * N + x, k[1] * N + y, k[2] * N + z);
                        d.push(a);
                        m.push(b);
                    }
                }
            }
            self.chunks.insert(
                k,
                Chunk {
                    d,
                    m,
                    edited: false,
                },
            );
        }
        self.chunks.get_mut(&k).unwrap()
    }
    /// Trilinear distance at a world point (for picking and raycasts).
    pub fn dist_at(&self, p: [f64; 3]) -> f64 {
        let q = [p[0] / self.h, p[1] / self.h, p[2] / self.h];
        let b = [q[0].floor(), q[1].floor(), q[2].floor()];
        let f = [q[0] - b[0], q[1] - b[1], q[2] - b[2]];
        let (i, j, k) = (b[0] as i32, b[1] as i32, b[2] as i32);
        let s = |dx: i32, dy: i32, dz: i32| self.sample(i + dx, j + dy, k + dz).0 as f64;
        let l = |a: f64, b: f64, t: f64| a + (b - a) * t;
        l(
            l(
                l(s(0, 0, 0), s(1, 0, 0), f[0]),
                l(s(0, 1, 0), s(1, 1, 0), f[0]),
                f[1],
            ),
            l(
                l(s(0, 0, 1), s(1, 0, 1), f[0]),
                l(s(0, 1, 1), s(1, 1, 1), f[0]),
                f[1],
            ),
            f[2],
        )
    }
    /// Sphere-trace from `o` along unit `d`; returns the hit distance or -1.
    pub fn raycast(&self, o: [f64; 3], d: [f64; 3], max: f64) -> f64 {
        let mut t = 0.0;
        let step = self.h * 0.5;
        let mut prev = self.dist_at(o);
        if prev < 0.0 {
            return 0.0;
        }
        while t < max {
            let nt = t + (prev.abs().max(step)).min(self.h * 4.0);
            let v = self.dist_at([o[0] + d[0] * nt, o[1] + d[1] * nt, o[2] + d[2] * nt]);
            if v < 0.0 {
                let (mut a, mut b) = (t, nt);
                for _ in 0..12 {
                    let m = 0.5 * (a + b);
                    if self.dist_at([o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m]) < 0.0 {
                        b = m;
                    } else {
                        a = m;
                    }
                }
                return b;
            }
            t = nt;
            prev = v;
        }
        -1.0
    }

    /// CSG brush. op: 0 add material, 1 subtract (dig), 2 paint only. `k` is the smoothing band (0 = hard). Returns the number of samples changed.
    #[allow(clippy::too_many_arguments)]
    pub fn brush(
        &mut self,
        op: u8,
        shape: u8,
        a: [f64; 3],
        b: [f64; 3],
        r: f64,
        k: f64,
        mat: u8,
    ) -> usize {
        let pad = r + k + self.h * 2.0;
        let lo = [
            a[0].min(b[0]) - pad,
            a[1].min(b[1]) - pad,
            a[2].min(b[2]) - pad,
        ];
        let hi = [
            a[0].max(b[0]) + pad,
            a[1].max(b[1]) + pad,
            a[2].max(b[2]) + pad,
        ];
        let (i0, i1) = (
            [
                (lo[0] / self.h).floor() as i32,
                (lo[1] / self.h).floor() as i32,
                (lo[2] / self.h).floor() as i32,
            ],
            [
                (hi[0] / self.h).ceil() as i32,
                (hi[1] / self.h).ceil() as i32,
                (hi[2] / self.h).ceil() as i32,
            ],
        );
        let mut changed = 0;
        for iz in i0[2]..=i1[2] {
            for iy in i0[1]..=i1[1] {
                for ix in i0[0]..=i1[0] {
                    let s = shape_dist(
                        shape,
                        a,
                        b,
                        r,
                        [ix as f64 * self.h, iy as f64 * self.h, iz as f64 * self.h],
                    );
                    if s > r + k + self.h * 2.0 && op != 2 {
                        continue;
                    }
                    let (cx, lx) = split(ix);
                    let (cy, ly) = split(iy);
                    let (cz, lz) = split(iz);
                    let key = [cx, cy, cz];
                    let (cur, cm) = {
                        let c = self.sample(ix, iy, iz);
                        (c.0 as f64, c.1)
                    };
                    let (nd, nm) = match op {
                        0 => {
                            let v = smin(cur, s, k);
                            (
                                v,
                                if s <= 0.0 || (v < cur - 1e-9 && s < cur) {
                                    mat
                                } else {
                                    cm
                                },
                            )
                        }
                        1 => {
                            let v = smax(cur, -s, k);
                            (v, cm)
                        }
                        _ => (
                            cur,
                            if s <= 0.0 && cur <= self.h * 1.5 {
                                mat
                            } else {
                                cm
                            },
                        ),
                    };
                    if (nd - cur).abs() < 1e-9 && nm == cm {
                        continue;
                    }
                    let c = self.chunk_mut(key);
                    let i = at(lx, ly, lz);
                    c.d[i] = nd as f32;
                    c.m[i] = nm;
                    c.edited = true;
                    changed += 1;
                    // this sample is read by this chunk and by neighbours that include it as their one-sample border
                    for dz in -1..=1i32 {
                        for dy in -1..=1i32 {
                            for dx in -1..=1i32 {
                                let ok = |d: i32, l: usize| {
                                    d == 0 || (d == -1 && l == 0) || (d == 1 && l == NU - 1)
                                };
                                if ok(dx, lx) && ok(dy, ly) && ok(dz, lz) {
                                    self.dirty.insert([cx + dx, cy + dy, cz + dz]);
                                }
                            }
                        }
                    }
                }
            }
        }
        changed
    }
    /// Chunks whose mesh is stale, drained. Sorted so results are deterministic.
    pub fn take_dirty(&mut self) -> Vec<Key> {
        let mut v: Vec<Key> = self.dirty.drain().collect();
        v.sort();
        v
    }
    pub fn mark_all_dirty(&mut self) {
        let ks: Vec<Key> = self.chunks.keys().copied().collect();
        for k in ks {
            for dz in -1..=1 {
                for dy in -1..=1 {
                    for dx in -1..=1 {
                        self.dirty.insert([k[0] + dx, k[1] + dy, k[2] + dz]);
                    }
                }
            }
        }
    }

    /// Surface-nets mesh of one chunk into `out` (cleared first). Positions are world units.
    pub fn mesh_chunk(&self, key: Key, out: &mut Mesh) {
        out.pos.clear();
        out.nrm.clear();
        out.mat.clear();
        out.idx.clear();
        const P: usize = NU + 2; // samples -1..=N
        let (bx, by, bz) = (key[0] * N, key[1] * N, key[2] * N);
        let mut sd = vec![0f32; P * P * P];
        let mut sm = vec![0u8; P * P * P];
        let pi = |x: i32, y: i32, z: i32| {
            ((z + 1) as usize * P + (y + 1) as usize) * P + (x + 1) as usize
        };
        for z in -1..=N {
            for y in -1..=N {
                for x in -1..=N {
                    let (d, m) = self.sample(bx + x, by + y, bz + z);
                    let i = pi(x, y, z);
                    sd[i] = d;
                    sm[i] = m;
                }
            }
        }
        // cells -1..N-1 per axis; vertex ids by cell
        const C: usize = NU + 1;
        let ci = |x: i32, y: i32, z: i32| {
            ((z + 1) as usize * C + (y + 1) as usize) * C + (x + 1) as usize
        };
        let mut vid = vec![u32::MAX; C * C * C];
        const CORN: [[i32; 3]; 8] = [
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
        let hh = self.h as f32;
        for z in -1..N {
            for y in -1..N {
                for x in -1..N {
                    let mut v = [0f32; 8];
                    let mut neg = 0;
                    for (c, o) in CORN.iter().enumerate() {
                        v[c] = sd[pi(x + o[0], y + o[1], z + o[2])];
                        if v[c] < 0.0 {
                            neg += 1;
                        }
                    }
                    if neg == 0 || neg == 8 {
                        continue;
                    }
                    let (mut sum, mut n) = ([0f32; 3], 0f32);
                    for e in EDGES {
                        let (a, b) = (e[0], e[1]);
                        if (v[a] < 0.0) != (v[b] < 0.0) {
                            let t = v[a] / (v[a] - v[b]);
                            for ax in 0..3 {
                                sum[ax] +=
                                    CORN[a][ax] as f32 + (CORN[b][ax] - CORN[a][ax]) as f32 * t;
                            }
                            n += 1.0;
                        }
                    }
                    // gradient of the trilinear field at the cell centre, from corner differences
                    let mut g = [0f32; 3];
                    for (c, o) in CORN.iter().enumerate() {
                        for ax in 0..3 {
                            g[ax] += if o[ax] == 1 { v[c] } else { -v[c] };
                        }
                    }
                    let gl = (g[0] * g[0] + g[1] * g[1] + g[2] * g[2]).sqrt().max(1e-9);
                    let mut best = 0;
                    let mut bd = f32::MAX;
                    for c in 0..8 {
                        if v[c].abs() < bd {
                            bd = v[c].abs();
                            best = c;
                        }
                    }
                    let o = CORN[best];
                    vid[ci(x, y, z)] = (out.pos.len() / 3) as u32;
                    out.pos.extend_from_slice(&[
                        (bx + x) as f32 * hh + sum[0] / n * hh,
                        (by + y) as f32 * hh + sum[1] / n * hh,
                        (bz + z) as f32 * hh + sum[2] / n * hh,
                    ]);
                    out.nrm
                        .extend_from_slice(&[g[0] / gl, g[1] / gl, g[2] / gl]);
                    out.mat.push(sm[pi(x + o[0], y + o[1], z + o[2])]);
                }
            }
        }
        for z in 0..N {
            for y in 0..N {
                for x in 0..N {
                    let d0 = sd[pi(x, y, z)];
                    for a in 0..3usize {
                        let e = [(a == 0) as i32, (a == 1) as i32, (a == 2) as i32];
                        let d1 = sd[pi(x + e[0], y + e[1], z + e[2])];
                        if (d0 < 0.0) == (d1 < 0.0) {
                            continue;
                        }
                        let (u, w) = ((a + 1) % 3, (a + 2) % 3);
                        let mut eu = [0; 3];
                        eu[u] = 1;
                        let mut ew = [0; 3];
                        ew[w] = 1;
                        let cell = |du: i32, dw: i32| {
                            vid[ci(
                                x - eu[0] * du - ew[0] * dw,
                                y - eu[1] * du - ew[1] * dw,
                                z - eu[2] * du - ew[2] * dw,
                            )]
                        };
                        let q = [cell(0, 0), cell(1, 0), cell(1, 1), cell(0, 1)];
                        if q.contains(&u32::MAX) {
                            continue;
                        }
                        if d0 < 0.0 {
                            out.idx
                                .extend_from_slice(&[q[0], q[1], q[2], q[0], q[2], q[3]]);
                        } else {
                            out.idx
                                .extend_from_slice(&[q[0], q[2], q[1], q[0], q[3], q[2]]);
                        }
                    }
                }
            }
        }
    }

    // ---- sparse saves: only edited chunks, as differences from the base field ----
    fn header(&self, count: usize) -> Vec<u32> {
        vec![
            0x3158_564e,
            1,
            (self.h as f32).to_bits(),
            self.base.seed as u32,
            (self.base.level as f32).to_bits(),
            (self.base.amp as f32).to_bits(),
            (self.base.freq as f32).to_bits(),
            count as u32,
        ]
    }
    fn encode_chunk(&self, k: &Key, w: &mut Vec<u32>) {
        w.extend([k[0] as u32, k[1] as u32, k[2] as u32]);
        let mut diff: Vec<u32> = Vec::with_capacity(NU * NU * NU * 2);
        let c = self.chunks.get(k);
        for z in 0..N {
            for y in 0..N {
                for x in 0..N {
                    match c {
                        Some(c) => {
                            let i = at(x as usize, y as usize, z as usize);
                            let (gd, gm) = self.gen(k[0] * N + x, k[1] * N + y, k[2] * N + z);
                            diff.push(if c.d[i] == gd {
                                0
                            } else {
                                (c.d[i] - gd).to_bits()
                            });
                            diff.push((c.m[i] ^ gm) as u32);
                        }
                        None => {
                            diff.push(0);
                            diff.push(0);
                        }
                    }
                }
            }
        }
        let mut i = 0;
        let mut body = Vec::new();
        while i < diff.len() {
            if diff[i] == 0 {
                let mut j = i;
                while j < diff.len() && diff[j] == 0 {
                    j += 1;
                }
                body.extend([0, (j - i) as u32]);
                i = j;
            } else {
                body.push(diff[i]);
                i += 1;
            }
        }
        w.push(body.len() as u32);
        w.extend(body);
    }
    fn to_bytes(w: &[u32]) -> Vec<u8> {
        w.iter().flat_map(|v| v.to_le_bytes()).collect()
    }
    pub fn save(&self) -> Vec<u8> {
        let mut keys: Vec<&Key> = self
            .chunks
            .iter()
            .filter(|(_, c)| c.edited)
            .map(|(k, _)| k)
            .collect();
        keys.sort();
        let mut w = self.header(keys.len());
        for k in keys {
            self.encode_chunk(k, &mut w);
        }
        Self::to_bytes(&w)
    }
    /// The named chunks as they are now (absent chunks are written as "base"). `restore` puts them back: the undo and redo of a brush.
    pub fn snapshot(&self, keys: &[Key]) -> Vec<u8> {
        let mut w = self.header(keys.len());
        for k in keys {
            self.encode_chunk(k, &mut w);
        }
        Self::to_bytes(&w)
    }
    /// Chunk keys a brush can touch (bounding box of the shape plus its band).
    pub fn brush_keys(&self, shape: u8, a: [f64; 3], b: [f64; 3], r: f64, k: f64) -> Vec<Key> {
        let _ = shape;
        let pad = r + k + self.h * 2.0;
        let c = self.h * N as f64;
        let mut out = Vec::new();
        let lo = [
            a[0].min(b[0]) - pad,
            a[1].min(b[1]) - pad,
            a[2].min(b[2]) - pad,
        ];
        let hi = [
            a[0].max(b[0]) + pad,
            a[1].max(b[1]) + pad,
            a[2].max(b[2]) + pad,
        ];
        for z in (lo[2] / c).floor() as i32..=(hi[2] / c).floor() as i32 {
            for y in (lo[1] / c).floor() as i32..=(hi[1] / c).floor() as i32 {
                for x in (lo[0] / c).floor() as i32..=(hi[0] / c).floor() as i32 {
                    out.push([x, y, z]);
                }
            }
        }
        out
    }
    pub fn load(&mut self, bytes: &[u8]) -> Result<usize, String> {
        self.parse(bytes, true)
    }
    pub fn restore(&mut self, bytes: &[u8]) -> Result<usize, String> {
        self.parse(bytes, false)
    }
    fn parse(&mut self, bytes: &[u8], replace_all: bool) -> Result<usize, String> {
        if bytes.len() < 32 || !bytes.len().is_multiple_of(4) {
            return Err("voxel save is truncated".into());
        }
        let w: Vec<u32> = bytes
            .as_chunks::<4>()
            .0
            .iter()
            .map(|b| u32::from_le_bytes([b[0], b[1], b[2], b[3]]))
            .collect();
        if w[0] != 0x3158_564e || w[1] != 1 {
            return Err("not a voxel save (or a newer version)".into());
        }
        if replace_all {
            let h = f32::from_bits(w[2]) as f64;
            if !(h > 0.0) {
                return Err("bad voxel size".into());
            }
            self.h = h;
            self.set_base(Base {
                seed: w[3] as i32,
                level: f32::from_bits(w[4]) as f64,
                amp: f32::from_bits(w[5]) as f64,
                freq: f32::from_bits(w[6]) as f64,
            });
            self.chunks.clear();
            self.dirty.clear();
        }
        let n = w[7] as usize;
        let mut p = 8;
        for _ in 0..n {
            if p + 4 > w.len() {
                return Err("voxel save is truncated".into());
            }
            let k = [w[p] as i32, w[p + 1] as i32, w[p + 2] as i32];
            let len = w[p + 3] as usize;
            p += 4;
            if p + len > w.len() {
                return Err("voxel save is truncated".into());
            }
            let body = &w[p..p + len];
            p += len;
            let mut diff = Vec::with_capacity(NU * NU * NU * 2);
            let mut i = 0;
            while i < body.len() {
                if body[i] == 0 {
                    if i + 1 >= body.len() {
                        return Err("bad run".into());
                    }
                    diff.resize(diff.len() + body[i + 1] as usize, 0);
                    i += 2;
                } else {
                    diff.push(body[i]);
                    i += 1;
                }
            }
            if diff.len() != NU * NU * NU * 2 {
                return Err("voxel chunk has the wrong size".into());
            }
            if !replace_all {
                self.chunks.remove(&k);
                for dz in -1..=1 {
                    for dy in -1..=1 {
                        for dx in -1..=1 {
                            self.dirty.insert([k[0] + dx, k[1] + dy, k[2] + dz]);
                        }
                    }
                }
                if diff.iter().all(|&v| v == 0) {
                    continue;
                }
            }
            let c = self.chunk_mut(k);
            c.edited = true;
            for z in 0..NU {
                for y in 0..NU {
                    for x in 0..NU {
                        let i = at(x, y, z);
                        let j = i * 2;
                        if diff[j] != 0 {
                            c.d[i] += f32::from_bits(diff[j]);
                        }
                        c.m[i] ^= diff[j + 1] as u8;
                    }
                }
            }
        }
        if replace_all {
            self.mark_all_dirty();
        }
        Ok(n)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn flat() -> VoxelWorld {
        VoxelWorld::new(
            Base {
                seed: 3,
                level: 0.0,
                amp: 0.0,
                freq: 0.05,
            },
            0.5,
        )
    }
    fn weld_closed(m: &Mesh) -> (usize, usize) {
        // (edges not shared by exactly two triangles, triangles) after welding equal positions
        let q = |i: u32| {
            let p = &m.pos[i as usize * 3..i as usize * 3 + 3];
            [
                (p[0] * 1000.0).round() as i64,
                (p[1] * 1000.0).round() as i64,
                (p[2] * 1000.0).round() as i64,
            ]
        };
        let mut e: HashMap<([i64; 3], [i64; 3]), u32> = HashMap::new();
        for t in m.idx.chunks(3) {
            for k in 0..3 {
                let (a, b) = (q(t[k]), q(t[(k + 1) % 3]));
                if a == b {
                    continue;
                }
                *e.entry(if a < b { (a, b) } else { (b, a) }).or_insert(0) += 1;
            }
        }
        (e.values().filter(|&&c| c != 2).count(), m.idx.len() / 3)
    }
    #[test]
    fn base_is_solid_below_and_air_above() {
        let w = flat();
        assert!(w.sample(0, -4, 0).0 < 0.0 && w.sample(0, 4, 0).0 > 0.0);
        assert_eq!(w.chunk_count(), 0);
    }
    #[test]
    fn sphere_is_a_closed_outward_surface_across_chunks() {
        let mut w = flat();
        w.brush(0, 0, [0.0, 14.0, 0.0], [0.0; 3], 5.0, 0.0, 1); // floating ball, spans several chunks
        let mut all = Mesh::default();
        let mut m = Mesh::default();
        let mut n = 0;
        for k in w.take_dirty() {
            w.mesh_chunk(k, &mut m);
            let o = (all.pos.len() / 3) as u32;
            all.pos.extend(&m.pos);
            all.nrm.extend(&m.nrm);
            all.idx.extend(m.idx.iter().map(|i| i + o));
            n += m.idx.len();
        }
        assert!(n > 0);
        // the ball floats above the ground, so keep only the ball's triangles
        let ball = Mesh {
            pos: all.pos.clone(),
            nrm: all.nrm.clone(),
            mat: vec![],
            idx: all
                .idx
                .chunks(3)
                .filter(|t| (0..3).all(|k| all.pos[t[k] as usize * 3 + 1] > 8.0))
                .flatten()
                .copied()
                .collect(),
        };
        let (open, tris) = weld_closed(&ball);
        assert!(tris > 100);
        assert_eq!(open, 0, "open edges: surface has a crack at a chunk border");
        for t in ball.idx.chunks(3) {
            let p = |i: u32| {
                [
                    all.pos[i as usize * 3] as f64,
                    all.pos[i as usize * 3 + 1] as f64 - 14.0,
                    all.pos[i as usize * 3 + 2] as f64,
                ]
            };
            let (a, b, c) = (p(t[0]), p(t[1]), p(t[2]));
            let e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            let e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            let nx = [
                e1[1] * e2[2] - e1[2] * e2[1],
                e1[2] * e2[0] - e1[0] * e2[2],
                e1[0] * e2[1] - e1[1] * e2[0],
            ];
            let cen = [
                (a[0] + b[0] + c[0]) / 3.0,
                (a[1] + b[1] + c[1]) / 3.0,
                (a[2] + b[2] + c[2]) / 3.0,
            ];
            assert!(
                nx[0] * cen[0] + nx[1] * cen[1] + nx[2] * cen[2] > 0.0,
                "inward-facing triangle"
            );
        }
    }
    #[test]
    fn digging_a_tunnel_opens_air_and_only_dirties_nearby_chunks() {
        let mut w = flat();
        assert!(w.sample(10, -6, 0).0 < 0.0);
        let ch = w.brush(1, 2, [-8.0, -3.0, 0.0], [8.0, -3.0, 0.0], 1.5, 0.0, 0);
        assert!(ch > 100);
        assert!(w.sample(0, -6, 0).0 > 0.0, "tunnel centre should be air");
        assert!(w.sample(0, -14, 0).0 < 0.0, "rock below stays solid");
        let d = w.take_dirty();
        assert!(!d.is_empty() && d.len() < 40, "dirty {}", d.len());
        assert!(w.take_dirty().is_empty());
        let mut m = Mesh::default();
        w.mesh_chunk([0, -1, 0], &mut m);
        assert!(!m.idx.is_empty());
        let t = w.raycast([-6.0, -3.0, 0.0], [1.0, 0.0, 0.0], 40.0);
        assert!(
            t > 14.0 && t < 17.0,
            "ray down the tunnel should hit its end cap near 15.5, got {t}"
        );
    }
    #[test]
    fn smooth_add_blends_and_paint_changes_material_only() {
        let mut w = flat();
        w.brush(0, 0, [0.0, 2.0, 0.0], [0.0; 3], 2.0, 1.5, 3);
        assert!(w.sample(0, 5, 0).0 < 0.0 && w.sample(0, 5, 0).1 == 3);
        let before = w.sample(20, -2, 0).0;
        w.brush(2, 0, [10.0, -1.0, 0.0], [0.0; 3], 3.0, 0.0, 7);
        assert!(w.sample(20, -2, 0).0 == before);
        assert!((0..40).any(|x| w.sample(x, -2, 0).1 == 7));
    }
    #[test]
    fn far_field_matches_the_voxel_surface_before_edits() {
        let w = VoxelWorld::new(
            Base {
                seed: 5,
                level: 1.0,
                amp: 6.0,
                freq: 0.03,
            },
            0.5,
        );
        let mut f = Vec::new();
        w.far_heights(-40.0, -40.0, 4.0, 21, &mut f);
        assert_eq!(f.len(), 441);
        for &(i, j) in &[(0usize, 0usize), (10, 10), (20, 5), (7, 19)] {
            let (x, z) = (-40.0 + i as f64 * 4.0, -40.0 + j as f64 * 4.0);
            let (ix, iz) = ((x / 0.5) as i32, (z / 0.5) as i32);
            let gy = f[j * 21 + i] as f64;
            let iy = (gy / 0.5).round() as i32;
            let d = w.sample(ix, iy, iz).0 as f64;
            assert!(
                (d - (iy as f64 * 0.5 - gy)).abs() < 1e-3,
                "voxel d {d} vs far {gy}"
            );
        }
    }
    #[test]
    fn snapshot_restore_is_an_exact_undo_and_redo() {
        let mut w = flat();
        let (a, b) = ([-6.0, -3.0, 0.0], [6.0, -3.0, 0.0]);
        let keys = w.brush_keys(2, a, b, 1.5, 0.0);
        let before = w.snapshot(&keys);
        w.brush(1, 2, a, b, 1.5, 0.0, 0);
        let after = w.snapshot(&keys);
        assert_ne!(before, after);
        assert!(w.sample(0, -6, 0).0 > 0.0);
        w.take_dirty();
        w.restore(&before).unwrap();
        assert!(w.sample(0, -6, 0).0 < 0.0, "undo should refill the tunnel");
        assert!(!w.take_dirty().is_empty());
        w.restore(&after).unwrap();
        assert!(w.sample(0, -6, 0).0 > 0.0);
        assert_eq!(w.snapshot(&keys), after);
    }
    #[test]
    #[ignore]
    fn bench_voxel() {
        // cargo test --release -p n0-scene bench_voxel -- --ignored --nocapture
        let mut w = VoxelWorld::new(Base::default(), 0.5);
        let t = std::time::Instant::now();
        let n = w.brush(1, 2, [-8.0, -3.0, 0.0], [8.0, -3.0, 0.0], 1.8, 0.3, 0);
        let bt = t.elapsed();
        let mut m = Mesh::default();
        let keys = w.take_dirty();
        let t = std::time::Instant::now();
        let mut tris = 0;
        for k in &keys {
            w.mesh_chunk(*k, &mut m);
            tris += m.idx.len() / 3;
        }
        let mt = t.elapsed();
        println!(
            "brush {} samples in {:?}; {} dirty chunks meshed in {:?} ({:?} per chunk, {} tris)",
            n,
            bt,
            keys.len(),
            mt,
            mt / keys.len() as u32,
            tris
        );
    }
    #[test]
    fn sparse_save_round_trips_and_is_small() {
        let mut w = flat();
        w.brush(1, 2, [-6.0, -3.0, 0.0], [6.0, -3.0, 0.0], 1.0, 0.5, 0);
        w.brush(0, 0, [0.0, 3.0, 8.0], [0.0; 3], 1.5, 0.0, 2);
        let bytes = w.save();
        assert!(
            bytes.len() < w.edited_count() * 4096 * 8,
            "save {} bytes for {} chunks",
            bytes.len(),
            w.edited_count()
        );
        let mut v = flat();
        assert_eq!(v.load(&bytes), Ok(w.edited_count()));
        assert_eq!(v.save(), bytes);
        for &(x, y, z) in &[
            (0, -6, 0),
            (3, -6, 1),
            (0, 6, 16),
            (10, -10, 10),
            (-12, -6, 0),
        ] {
            assert_eq!(w.sample(x, y, z), v.sample(x, y, z));
        }
        assert!(!v.take_dirty().is_empty());
        assert!(v.load(&bytes[..10]).is_err());
    }
}
