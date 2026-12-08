//! Voronoi prefracture of a box (M2 destruction tier b): scatter sites (denser near the impact), cut the box by the bisector planes of each site, and hand back convex pieces
//! with a collider hull, flat-shaded triangles and a per-vertex tag (1 = original outer face, 0 = fresh fracture face). Pure and deterministic for a seed.
use n0_math::noise::Mulberry32;

type V3 = [f64; 3];
#[inline]
fn sub(a: V3, b: V3) -> V3 {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
#[inline]
fn dot(a: V3, b: V3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
#[inline]
fn cross(a: V3, b: V3) -> V3 {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}
#[inline]
fn norm(a: V3) -> V3 {
    let l = dot(a, a).sqrt().max(1e-12);
    [a[0] / l, a[1] / l, a[2] / l]
}
const EPS: f64 = 1e-9;

#[derive(Clone)]
struct Face {
    pts: Vec<V3>,
    outer: bool,
}

/// One convex piece. All coordinates are relative to `centroid` (box-local space).
pub struct Piece {
    pub centroid: V3,
    pub volume: f64,
    pub hull: Vec<f32>,
    pub verts: Vec<f32>,
    pub idx: Vec<u32>,
} // verts: pos(3) normal(3) tag(1) per vertex

fn clip(faces: &[Face], n: V3, d: f64) -> Vec<Face> {
    // keep n.p <= d
    let mut out: Vec<Face> = Vec::new();
    let mut cut: Vec<V3> = Vec::new();
    for f in faces {
        let m = f.pts.len();
        let mut poly: Vec<V3> = Vec::with_capacity(m + 2);
        for i in 0..m {
            let (a, b) = (f.pts[i], f.pts[(i + 1) % m]);
            let (da, db) = (dot(n, a) - d, dot(n, b) - d);
            if da <= EPS {
                poly.push(a);
            }
            if (da < -EPS && db > EPS) || (da > EPS && db < -EPS) {
                let t = da / (da - db);
                let p = [
                    a[0] + (b[0] - a[0]) * t,
                    a[1] + (b[1] - a[1]) * t,
                    a[2] + (b[2] - a[2]) * t,
                ];
                poly.push(p);
                cut.push(p);
            } else if da.abs() <= EPS {
                cut.push(a);
            }
        }
        if poly.len() >= 3 {
            out.push(Face {
                pts: poly,
                outer: f.outer,
            });
        }
    }
    // cap polygon: the distinct points on the plane, ordered around their centre
    let mut u: Vec<V3> = Vec::new();
    for p in cut {
        if !u.iter().any(|q| {
            let e = sub(*q, p);
            dot(e, e) < 1e-14
        }) {
            u.push(p);
        }
    }
    if u.len() >= 3 {
        let c = [
            u.iter().map(|p| p[0]).sum::<f64>() / u.len() as f64,
            u.iter().map(|p| p[1]).sum::<f64>() / u.len() as f64,
            u.iter().map(|p| p[2]).sum::<f64>() / u.len() as f64,
        ];
        let t = if n[0].abs() < 0.9 {
            norm(cross(n, [1.0, 0.0, 0.0]))
        } else {
            norm(cross(n, [0.0, 1.0, 0.0]))
        };
        let b = cross(n, t);
        u.sort_by(|p, q| {
            let (pp, qq) = (sub(*p, c), sub(*q, c));
            dot(pp, b)
                .atan2(dot(pp, t))
                .total_cmp(&dot(qq, b).atan2(dot(qq, t)))
        });
        out.push(Face {
            pts: u,
            outer: false,
        });
    }
    out
}

fn box_faces(h: V3) -> Vec<Face> {
    let (x, y, z) = (h[0], h[1], h[2]);
    let q = |a: V3, b: V3, c: V3, d: V3| Face {
        pts: vec![a, b, c, d],
        outer: true,
    };
    vec![
        q([x, -y, -z], [x, y, -z], [x, y, z], [x, -y, z]),
        q([-x, -y, z], [-x, y, z], [-x, y, -z], [-x, -y, -z]),
        q([-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z]),
        q([-x, -y, z], [-x, -y, -z], [x, -y, -z], [x, -y, z]),
        q([-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]),
        q([x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]),
    ]
}

/// Fracture a box with half extents `half` into at most `count` pieces. `impact` (box-local) pulls half the sites toward it, so pieces are small where it was hit.
pub fn fracture_box(half: V3, count: usize, seed: i32, impact: V3) -> Vec<Piece> {
    let count = count.clamp(2, 96);
    let mut rng = Mulberry32::new(seed);
    let mut sites: Vec<V3> = Vec::new();
    let span = half[0].max(half[1]).max(half[2]);
    let min_d = span * 2.0 / (count as f64).powf(1.0 / 3.0) * 0.18;
    let mut tries = 0;
    while sites.len() < count && tries < count * 60 {
        tries += 1;
        let near = sites.len() < count / 2;
        let mut p = [0.0; 3];
        for a in 0..3 {
            let u = rng.next() * 2.0 - 1.0;
            p[a] = if near {
                let g = (rng.next() + rng.next() + rng.next() - 1.5) * 0.8;
                (impact[a] + g * half[a] * 0.7).clamp(-half[a] * 0.98, half[a] * 0.98)
            } else {
                u * half[a] * 0.98
            };
        }
        if sites.iter().all(|s| {
            let e = sub(*s, p);
            dot(e, e).sqrt() > min_d
        }) {
            sites.push(p);
        }
    }
    let mut out = Vec::new();
    for (i, &si) in sites.iter().enumerate() {
        let mut faces = box_faces(half);
        let mut order: Vec<usize> = (0..sites.len()).filter(|&j| j != i).collect();
        order.sort_by(|&a, &b| {
            let (da, db) = (sub(sites[a], si), sub(sites[b], si));
            dot(da, da).total_cmp(&dot(db, db))
        });
        for j in order {
            let sj = sites[j];
            let dv = sub(sj, si);
            let reach = faces
                .iter()
                .flat_map(|f| f.pts.iter())
                .map(|p| {
                    let e = sub(*p, si);
                    dot(e, e)
                })
                .fold(0.0, f64::max)
                .sqrt();
            if dot(dv, dv).sqrt() * 0.5 > reach + 1e-6 {
                break;
            } // every later site is farther: nothing left can cut this cell
            let n = norm(dv);
            let d = dot(
                n,
                [
                    (si[0] + sj[0]) * 0.5,
                    (si[1] + sj[1]) * 0.5,
                    (si[2] + sj[2]) * 0.5,
                ],
            );
            faces = clip(&faces, n, d);
            if faces.len() < 4 {
                break;
            }
        }
        if faces.len() < 4 {
            continue;
        }
        // volume and centroid from tetrahedra against the site (inside every cell)
        let (mut vol, mut cx, mut cy, mut cz) = (0.0, 0.0, 0.0, 0.0);
        for f in &faces {
            for k in 1..f.pts.len() - 1 {
                let (a, b, c) = (sub(f.pts[0], si), sub(f.pts[k], si), sub(f.pts[k + 1], si));
                let v = dot(a, cross(b, c)).abs() / 6.0;
                vol += v;
                cx += v * (a[0] + b[0] + c[0]) / 4.0;
                cy += v * (a[1] + b[1] + c[1]) / 4.0;
                cz += v * (a[2] + b[2] + c[2]) / 4.0;
            }
        }
        if vol < 1e-9 {
            continue;
        }
        let cen = [si[0] + cx / vol, si[1] + cy / vol, si[2] + cz / vol];
        let mut hull: Vec<V3> = Vec::new();
        let (mut verts, mut idx) = (Vec::new(), Vec::new());
        for f in &faces {
            for p in &f.pts {
                if !hull.iter().any(|q| {
                    let e = sub(*q, *p);
                    dot(e, e) < 1e-12
                }) {
                    hull.push(*p);
                }
            }
            let mut nn = norm(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0])));
            let fc = [
                f.pts.iter().map(|p| p[0]).sum::<f64>() / f.pts.len() as f64,
                f.pts.iter().map(|p| p[1]).sum::<f64>() / f.pts.len() as f64,
                f.pts.iter().map(|p| p[2]).sum::<f64>() / f.pts.len() as f64,
            ];
            let flip = dot(nn, sub(fc, si)) < 0.0;
            if flip {
                nn = [-nn[0], -nn[1], -nn[2]];
            }
            let base = (verts.len() / 7) as u32;
            let m = f.pts.len();
            for k in 0..m {
                let p = if flip { f.pts[m - 1 - k] } else { f.pts[k] };
                verts.extend_from_slice(&[
                    (p[0] - cen[0]) as f32,
                    (p[1] - cen[1]) as f32,
                    (p[2] - cen[2]) as f32,
                    nn[0] as f32,
                    nn[1] as f32,
                    nn[2] as f32,
                    if f.outer { 1.0 } else { 0.0 },
                ]);
            }
            for k in 1..m as u32 - 1 {
                idx.extend_from_slice(&[base, base + k, base + k + 1]);
            }
        }
        out.push(Piece {
            centroid: cen,
            volume: vol,
            hull: hull
                .iter()
                .flat_map(|p| {
                    [
                        (p[0] - cen[0]) as f32,
                        (p[1] - cen[1]) as f32,
                        (p[2] - cen[2]) as f32,
                    ]
                })
                .collect(),
            verts,
            idx,
        });
    }
    out
}

/// Flat encoding for JS (all f32; counts are exact below 2^24): [pieces, then per piece: cx, cy, cz, volume, nHull, nVerts, nIdx, hull.., verts.., idx..].
pub fn encode(pieces: &[Piece]) -> Vec<f32> {
    let mut w = vec![pieces.len() as f32];
    for p in pieces {
        w.extend([
            p.centroid[0] as f32,
            p.centroid[1] as f32,
            p.centroid[2] as f32,
            p.volume as f32,
            (p.hull.len() / 3) as f32,
            (p.verts.len() / 7) as f32,
            p.idx.len() as f32,
        ]);
        w.extend(&p.hull);
        w.extend(&p.verts);
        w.extend(p.idx.iter().map(|&i| i as f32));
    }
    w
}

#[cfg(test)]
mod tests {
    use super::*;
    const H: V3 = [1.5, 1.0, 0.25];
    #[test]
    fn pieces_tile_the_box_exactly() {
        for &(n, s) in &[(8usize, 1), (24, 7), (60, 3)] {
            let p = fracture_box(H, n, s, [0.5, 0.2, 0.0]);
            let vol: f64 = p.iter().map(|x| x.volume).sum();
            let box_v = 8.0 * H[0] * H[1] * H[2];
            assert!(p.len() >= n * 3 / 4, "only {} pieces of {}", p.len(), n);
            assert!(
                (vol - box_v).abs() / box_v < 1e-6,
                "volume {vol} vs box {box_v} for n={n}"
            );
        }
    }
    #[test]
    fn pieces_are_convex_inside_the_box_and_deterministic() {
        let a = fracture_box(H, 20, 11, [0.0, 0.5, 0.0]);
        let b = fracture_box(H, 20, 11, [0.0, 0.5, 0.0]);
        assert_eq!(encode(&a), encode(&b));
        assert_ne!(
            encode(&a),
            encode(&fracture_box(H, 20, 12, [0.0, 0.5, 0.0]))
        );
        for p in &a {
            assert!(p.hull.len() >= 12);
            for q in p.hull.chunks(3) {
                for ax in 0..3 {
                    assert!((q[ax] as f64 + p.centroid[ax]).abs() <= H[ax] + 1e-4);
                }
            }
            for t in p.idx.chunks(3) {
                let v = |i: u32| {
                    let o = i as usize * 7;
                    [
                        p.verts[o] as f64,
                        p.verts[o + 1] as f64,
                        p.verts[o + 2] as f64,
                    ]
                };
                let (x, y, z) = (v(t[0]), v(t[1]), v(t[2]));
                let n = cross(sub(y, x), sub(z, x));
                assert!(
                    dot(n, x) >= -1e-6,
                    "face points into the piece (centroid is inside a convex cell)"
                );
            }
        }
    }
    #[test]
    fn pieces_are_smaller_near_the_impact() {
        let p = fracture_box([2.0, 1.0, 0.3], 40, 5, [1.5, 0.0, 0.0]);
        let near: Vec<f64> = p
            .iter()
            .filter(|x| (x.centroid[0] - 1.5).abs() < 0.8)
            .map(|x| x.volume)
            .collect();
        let far: Vec<f64> = p
            .iter()
            .filter(|x| (x.centroid[0] + 1.5).abs() < 0.8)
            .map(|x| x.volume)
            .collect();
        assert!(!near.is_empty() && !far.is_empty());
        let avg = |v: &[f64]| v.iter().sum::<f64>() / v.len() as f64;
        assert!(
            avg(&near) < avg(&far),
            "near {} far {}",
            avg(&near),
            avg(&far)
        );
    }
}
