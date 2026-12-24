//! Four-way tree for tracing: made from the two-way tree in `bvh.rs`, so one step tests four boxes at once (wasm SIMD in the browser).

use crate::bvh::Node;
use crate::math::*;

/// A place to go next: `n` is 0 for another wide node at `at`, or the item count of a leaf that starts at `at`.
#[derive(Clone, Copy, Default)]
pub struct Link {
    pub at: u32,
    pub n: u32,
}

/// Boxes of up to four children, one lane each. Empty lanes hold an inside-out box that nothing hits.
#[derive(Clone, Copy)]
#[repr(C, align(16))]
pub struct Wide {
    pub lo: [[f32; 4]; 3],
    pub hi: [[f32; 4]; 3],
    pub kid: [Link; 4],
}

/// Ray in the form the box test wants: origin and one over direction.
#[derive(Clone, Copy)]
pub struct Slab {
    pub o: V,
    pub inv: V,
}

impl Slab {
    pub fn new(o: V, d: V) -> Slab {
        let nz = |x: f32| if x.abs() < 1e-12 { 1e-12 } else { x };
        Slab {
            o,
            inv: v(1.0 / nz(d.x), 1.0 / nz(d.y), 1.0 / nz(d.z)),
        }
    }
}

/// Turns the two-way tree `from` into wide nodes at the end of `out`; `base` is added to leaf positions.
pub fn widen(from: &[Node], out: &mut Vec<Wide>, base: u32) -> Link {
    fn link(from: &[Node], i: usize, out: &mut Vec<Wide>, base: u32) -> Link {
        let nd = &from[i];
        if nd.n > 0 {
            return Link {
                at: nd.a + base,
                n: nd.n,
            };
        }
        // open the biggest inner child until there are four
        let mut kids = vec![i + 1, nd.a as usize];
        while kids.len() < 4 {
            let size = |k: usize| {
                let e = from[k].hi - from[k].lo;
                e.x * e.y + e.y * e.z + e.z * e.x
            };
            let Some(k) = (0..kids.len())
                .filter(|&k| from[kids[k]].n == 0)
                .max_by(|&a, &b| size(kids[a]).total_cmp(&size(kids[b])))
            else {
                break;
            };
            let j = kids[k];
            kids[k] = j + 1;
            kids.push(from[j].a as usize);
        }
        let at = out.len();
        out.push(Wide {
            lo: [[f32::INFINITY; 4]; 3],
            hi: [[f32::NEG_INFINITY; 4]; 3],
            kid: [Link::default(); 4],
        });
        for (lane, &k) in kids.iter().enumerate() {
            let q = &from[k];
            let l = link(from, k, out, base);
            let w = &mut out[at];
            for a in 0..3 {
                w.lo[a][lane] = q.lo.axis(a);
                w.hi[a][lane] = q.hi.axis(a);
            }
            w.kid[lane] = l;
        }
        Link {
            at: at as u32,
            n: 0,
        }
    }
    link(from, 0, out, base)
}

impl Wide {
    /// Bit per child that is hit before `best`, and where each box is entered.
    #[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
    #[inline(always)]
    pub fn hits(&self, r: &Slab, best: f32) -> (u32, [f32; 4]) {
        use core::arch::wasm32::*;
        // SAFETY: the reference points at four readable floats, and v128_load has no alignment rule
        let load = |a: &[f32; 4]| unsafe { v128_load(a.as_ptr() as *const v128) };
        let mut tn = f32x4_splat(0.0);
        let mut tf = f32x4_splat(best);
        for (a, (o, inv)) in [(r.o.x, r.inv.x), (r.o.y, r.inv.y), (r.o.z, r.inv.z)]
            .into_iter()
            .enumerate()
        {
            let (o, i) = (f32x4_splat(o), f32x4_splat(inv));
            let (l, h) = if inv < 0.0 {
                (&self.hi[a], &self.lo[a])
            } else {
                (&self.lo[a], &self.hi[a])
            };
            tn = f32x4_pmax(tn, f32x4_mul(f32x4_sub(load(l), o), i));
            tf = f32x4_pmin(tf, f32x4_mul(f32x4_sub(load(h), o), i));
        }
        let m = i32x4_bitmask(f32x4_le(tn, tf)) as u32;
        (
            m,
            [
                f32x4_extract_lane::<0>(tn),
                f32x4_extract_lane::<1>(tn),
                f32x4_extract_lane::<2>(tn),
                f32x4_extract_lane::<3>(tn),
            ],
        )
    }

    #[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
    #[inline(always)]
    pub fn hits(&self, r: &Slab, best: f32) -> (u32, [f32; 4]) {
        let mut tn = [0.0f32; 4];
        let mut m = 0;
        for k in 0..4 {
            let mut tf = best;
            for (a, (o, inv)) in [(r.o.x, r.inv.x), (r.o.y, r.inv.y), (r.o.z, r.inv.z)]
                .into_iter()
                .enumerate()
            {
                let (l, h) = if inv < 0.0 {
                    (self.hi[a][k], self.lo[a][k])
                } else {
                    (self.lo[a][k], self.hi[a][k])
                };
                tn[k] = tn[k].max((l - o) * inv);
                tf = tf.min((h - o) * inv);
            }
            m |= ((tn[k] <= tf) as u32) << k;
        }
        (m, tn)
    }
}

/// Where to look next, nearest first. One stack serves the tree over copies and the trees inside them.
pub struct Todo {
    s: [(Link, f32); 160],
    n: usize,
}

impl Todo {
    #[inline(always)]
    pub fn new() -> Todo {
        Todo {
            s: [(Link { at: 0, n: 0 }, 0.0); 160],
            n: 0,
        }
    }
    #[inline(always)]
    pub fn mark(&self) -> usize {
        self.n
    }
    /// Next place that can still beat `best`, down to the mark.
    #[inline(always)]
    pub fn pop(&mut self, mark: usize, best: f32) -> Option<Link> {
        while self.n > mark {
            self.n -= 1;
            let (l, t) = self.s[self.n];
            if t <= best {
                return Some(l);
            }
        }
        None
    }
    /// Adds the children that were hit, farthest first, so the nearest comes back first.
    #[inline(always)]
    pub fn push(&mut self, w: &Wide, mut mask: u32, t: &[f32; 4]) {
        let from = self.n;
        while mask != 0 {
            let k = mask.trailing_zeros() as usize;
            mask &= mask - 1;
            if self.n >= self.s.len() {
                return;
            }
            let mut i = self.n;
            while i > from && self.s[i - 1].1 < t[k] {
                self.s[i] = self.s[i - 1];
                i -= 1;
            }
            self.s[i] = (w.kid[k], t[k]);
            self.n += 1;
        }
    }
}
