//! Binned-SAH bounding volume hierarchy. The same builder makes the tree of a mesh and the tree over all placed copies.

use crate::math::*;

#[derive(Clone, Copy)]
pub struct Node {
    pub lo: V,
    pub hi: V,
    /// leaf: first slot; inner: index of the right child (the left child is next)
    pub a: u32,
    /// leaf: item count (> 0); inner: 0
    pub n: u32,
}

pub fn tri_hit(a: V, b: V, c: V, o: V, d: V, tmax: f32) -> Option<(f32, f32, f32)> {
    let e1 = b - a;
    let e2 = c - a;
    let p = d.cross(e2);
    let det = e1.dot(p);
    if det.abs() < 1e-22 {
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

pub fn build(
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
    idx
}
