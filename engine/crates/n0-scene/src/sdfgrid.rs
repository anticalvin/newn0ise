//! Mesh to signed-distance grid for Studio booleans (the Rust replacement for `gridFromMesh`'s per-sample JS closest-point query).
//! A median-split BVH over triangles answers each grid sample's nearest-triangle query; sign comes from the closest face's normal,
//! exactly like `src/sdf/grid.js` and `src/bvh.js`. One call fills the whole grid: no per-sample allocation, no boundary crossing.

#[derive(Clone, Copy)]
struct Node {
    lo: [f32; 3],
    hi: [f32; 3],
    left: u32,
    count: u32,
} // count > 0: leaf covering tri_order[left..left+count]; else children left and left+1

pub struct Bvh<'a> {
    pos: &'a [f32],
    idx: &'a [u32],
    nodes: Vec<Node>,
    order: Vec<u32>,
}

fn tri(pos: &[f32], idx: &[u32], t: usize) -> [[f32; 3]; 3] {
    let g = |k: usize| {
        let i = idx[t * 3 + k] as usize * 3;
        [pos[i], pos[i + 1], pos[i + 2]]
    };
    [g(0), g(1), g(2)]
}

impl<'a> Bvh<'a> {
    pub fn build(pos: &'a [f32], idx: &'a [u32]) -> Bvh<'a> {
        let nt = idx.len() / 3;
        let mut order: Vec<u32> = (0..nt as u32).collect();
        let cent: Vec<[f32; 3]> = (0..nt)
            .map(|t| {
                let v = tri(pos, idx, t);
                [
                    (v[0][0] + v[1][0] + v[2][0]) / 3.0,
                    (v[0][1] + v[1][1] + v[2][1]) / 3.0,
                    (v[0][2] + v[1][2] + v[2][2]) / 3.0,
                ]
            })
            .collect();
        let mut nodes = Vec::with_capacity(nt / 2 + 2);
        nodes.push(Node {
            lo: [0.0; 3],
            hi: [0.0; 3],
            left: 0,
            count: 0,
        });
        Self::split(pos, idx, &cent, &mut order, &mut nodes, 0, 0, nt);
        Bvh {
            pos,
            idx,
            nodes,
            order,
        }
    }
    fn bounds(pos: &[f32], idx: &[u32], order: &[u32]) -> ([f32; 3], [f32; 3]) {
        let (mut lo, mut hi) = ([f32::MAX; 3], [f32::MIN; 3]);
        for &t in order {
            for v in tri(pos, idx, t as usize) {
                for a in 0..3 {
                    lo[a] = lo[a].min(v[a]);
                    hi[a] = hi[a].max(v[a]);
                }
            }
        }
        (lo, hi)
    }
    #[allow(clippy::too_many_arguments)]
    fn split(
        pos: &[f32],
        idx: &[u32],
        cent: &[[f32; 3]],
        order: &mut [u32],
        nodes: &mut Vec<Node>,
        node: usize,
        start: usize,
        end: usize,
    ) {
        let (lo, hi) = Self::bounds(pos, idx, &order[start..end]);
        nodes[node].lo = lo;
        nodes[node].hi = hi;
        let n = end - start;
        if n <= 4 {
            nodes[node].left = start as u32;
            nodes[node].count = n as u32;
            return;
        }
        let ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
        let axis = if ext[0] >= ext[1] && ext[0] >= ext[2] {
            0
        } else if ext[1] >= ext[2] {
            1
        } else {
            2
        };
        let mid = start + n / 2;
        order[start..end].select_nth_unstable_by(n / 2, |a, b| {
            cent[*a as usize][axis].total_cmp(&cent[*b as usize][axis])
        });
        let l = nodes.len();
        nodes.push(Node {
            lo: [0.0; 3],
            hi: [0.0; 3],
            left: 0,
            count: 0,
        });
        nodes.push(Node {
            lo: [0.0; 3],
            hi: [0.0; 3],
            left: 0,
            count: 0,
        });
        nodes[node].left = l as u32;
        nodes[node].count = 0;
        Self::split(pos, idx, cent, order, nodes, l, start, mid);
        Self::split(pos, idx, cent, order, nodes, l + 1, mid, end);
    }
    #[inline]
    fn box_d2(n: &Node, p: [f32; 3]) -> f32 {
        let mut d = 0.0;
        for a in 0..3 {
            let v = (n.lo[a] - p[a]).max(0.0).max(p[a] - n.hi[a]);
            d += v * v;
        }
        d
    }

    /// Nearest triangle to `p`: (squared distance, closest point, triangle index).
    pub fn closest(&self, p: [f32; 3]) -> Option<(f32, [f32; 3], usize)> {
        self.closest_hint(p, usize::MAX)
    }
    /// Same, seeded with a triangle that is probably close (the previous grid sample's answer), which lets the traversal prune almost everything.
    pub fn closest_hint(&self, p: [f32; 3], hint: usize) -> Option<(f32, [f32; 3], usize)> {
        if self.nodes[0].count == 0 && self.nodes.len() == 1 {
            return None;
        }
        let (mut best, mut bq, mut bt) = (f32::MAX, [0.0; 3], usize::MAX);
        if hint != usize::MAX {
            let (d, q) = closest_on_tri(p, tri(self.pos, self.idx, hint));
            best = d;
            bq = q;
            bt = hint;
        }
        let mut stack = [0u32; 64];
        let mut sp = 1;
        stack[0] = 0;
        while sp > 0 {
            sp -= 1;
            let n = &self.nodes[stack[sp] as usize];
            if Self::box_d2(n, p) >= best {
                continue;
            }
            if n.count > 0 {
                for k in 0..n.count as usize {
                    let t = self.order[n.left as usize + k] as usize;
                    let v = tri(self.pos, self.idx, t);
                    let (d, q) = closest_on_tri(p, v);
                    if d < best {
                        best = d;
                        bq = q;
                        bt = t;
                    }
                }
            } else {
                let (a, b) = (n.left, n.left + 1);
                let (da, db) = (
                    Self::box_d2(&self.nodes[a as usize], p),
                    Self::box_d2(&self.nodes[b as usize], p),
                );
                // push the nearer child last so it is visited first
                if da < db {
                    stack[sp] = b;
                    stack[sp + 1] = a;
                } else {
                    stack[sp] = a;
                    stack[sp + 1] = b;
                }
                sp += 2;
            }
        }
        (bt != usize::MAX).then_some((best, bq, bt))
    }
    /// Signed distance: negative where the point is behind the closest face's normal.
    pub fn signed(&self, p: [f32; 3]) -> (f32, f32) {
        let (d, s, _) = self.signed_hint(p, usize::MAX);
        (d, s)
    }
    pub fn signed_hint(&self, p: [f32; 3], hint: usize) -> (f32, f32, usize) {
        match self.closest_hint(p, hint) {
            None => (1e6, 1.0, usize::MAX),
            Some((d2, q, t)) => {
                let v = tri(self.pos, self.idx, t);
                let u = sub(v[1], v[0]);
                let w = sub(v[2], v[0]);
                let n = cross(u, w);
                let s = if dot(sub(p, q), n) < 0.0 { -1.0 } else { 1.0 };
                (d2.sqrt(), s, t)
            }
        }
    }
}
#[inline]
fn sub(a: [f32; 3], b: [f32; 3]) -> [f32; 3] {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
#[inline]
fn dot(a: [f32; 3], b: [f32; 3]) -> f32 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
#[inline]
fn cross(a: [f32; 3], b: [f32; 3]) -> [f32; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

/// Closest point on a triangle (Ericson, Real-Time Collision Detection), the same branches as `closestOnTri` in grid.js.
fn closest_on_tri(p: [f32; 3], v: [[f32; 3]; 3]) -> (f32, [f32; 3]) {
    let [a, b, c] = v;
    let ab = sub(b, a);
    let ac = sub(c, a);
    let ap = sub(p, a);
    let (d1, d2) = (dot(ab, ap), dot(ac, ap));
    let q;
    if d1 <= 0.0 && d2 <= 0.0 {
        q = a;
    } else {
        let bp = sub(p, b);
        let (d3, d4) = (dot(ab, bp), dot(ac, bp));
        if d3 >= 0.0 && d4 <= d3 {
            q = b;
        } else {
            let vc = d1 * d4 - d3 * d2;
            if vc <= 0.0 && d1 >= 0.0 && d3 <= 0.0 {
                let t = d1 / (d1 - d3);
                q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
            } else {
                let cp = sub(p, c);
                let (d5, d6) = (dot(ab, cp), dot(ac, cp));
                if d6 >= 0.0 && d5 <= d6 {
                    q = c;
                } else {
                    let vb = d5 * d2 - d1 * d6;
                    if vb <= 0.0 && d2 >= 0.0 && d6 <= 0.0 {
                        let t = d2 / (d2 - d6);
                        q = [a[0] + ac[0] * t, a[1] + ac[1] * t, a[2] + ac[2] * t];
                    } else {
                        let va = d3 * d6 - d5 * d4;
                        if va <= 0.0 && d4 - d3 >= 0.0 && d5 - d6 >= 0.0 {
                            let t = (d4 - d3) / ((d4 - d3) + (d5 - d6));
                            q = [
                                b[0] + (c[0] - b[0]) * t,
                                b[1] + (c[1] - b[1]) * t,
                                b[2] + (c[2] - b[2]) * t,
                            ];
                        } else {
                            let den = 1.0 / (va + vb + vc);
                            let (s, t) = (vb * den, vc * den);
                            q = [
                                a[0] + ab[0] * s + ac[0] * t,
                                a[1] + ab[1] * s + ac[1] * t,
                                a[2] + ab[2] * s + ac[2] * t,
                            ];
                        }
                    }
                }
            }
        }
    }
    let d = sub(p, q);
    (dot(d, d), q)
}

/// Fill `out` (nx*ny*nz, x fastest) with the field of `gridFromMesh`: watertight meshes get signed distance, open ones distance minus `shell`.
pub fn grid(
    pos: &[f32],
    idx: &[u32],
    min: [f64; 3],
    cell: f64,
    dims: [usize; 3],
    watertight: bool,
    shell: f64,
    out: &mut [f32],
) -> Result<(), String> {
    if !idx.len().is_multiple_of(3) || idx.is_empty() {
        return Err("mesh needs whole triangles".into());
    }
    if idx.iter().any(|&i| i as usize * 3 + 2 >= pos.len()) {
        return Err("index out of range".into());
    }
    if out.len() != dims[0] * dims[1] * dims[2] {
        return Err("output size does not match dims".into());
    }
    let bvh = Bvh::build(pos, idx);
    let mut i = 0;
    let mut hint = usize::MAX;
    for z in 0..dims[2] {
        for y in 0..dims[1] {
            for x in 0..dims[0] {
                let p = [
                    (min[0] + x as f64 * cell) as f32,
                    (min[1] + y as f64 * cell) as f32,
                    (min[2] + z as f64 * cell) as f32,
                ];
                let (d, s, t) = bvh.signed_hint(p, hint);
                hint = t;
                out[i] = if watertight { d * s } else { d - shell as f32 };
                i += 1;
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn cube() -> (Vec<f32>, Vec<u32>) {
        let p = vec![
            -1., -1., -1., 1., -1., -1., 1., 1., -1., -1., 1., -1., -1., -1., 1., 1., -1., 1., 1.,
            1., 1., -1., 1., 1.,
        ];
        let i = vec![
            0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6,
            5, 3, 0, 4, 3, 4, 7,
        ];
        (p, i)
    }
    #[test]
    fn cube_signed_distance() {
        let (p, i) = cube();
        let b = Bvh::build(&p, &i);
        let (d, s) = b.signed([0.0, 0.0, 0.0]);
        assert!((d - 1.0).abs() < 1e-5 && s < 0.0, "{d} {s}");
        let (d, s) = b.signed([3.0, 0.0, 0.0]);
        assert!((d - 2.0).abs() < 1e-5 && s > 0.0);
    }
    #[test]
    fn grid_fills_and_validates() {
        let (p, i) = cube();
        let mut out = vec![0f32; 6 * 6 * 6];
        grid(&p, &i, [-1.5; 3], 0.6, [6; 3], true, 0.0, &mut out).unwrap();
        assert!(out.iter().any(|v| *v < 0.0) && out.iter().any(|v| *v > 0.0));
        assert!(grid(&p, &[0, 1, 99], [0.0; 3], 1.0, [6; 3], true, 0.0, &mut out).is_err());
        assert!(grid(&p, &i, [0.0; 3], 1.0, [2; 3], true, 0.0, &mut out).is_err());
    }
}
