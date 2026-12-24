//! Scattering: GGX reflection, rough glass, cosine sampling and the direct-light evaluation.

use crate::math::*;
use crate::sampler::Rng;
use std::f32::consts::PI;

pub fn reflect(d: V, n: V) -> V {
    d - n * (2.0 * d.dot(n))
}

pub fn basis(n: V) -> (V, V) {
    let a = if n.x.abs() > 0.9 {
        v(0.0, 1.0, 0.0)
    } else {
        v(1.0, 0.0, 0.0)
    };
    let t = n.cross(a).norm();
    (t, n.cross(t))
}

pub fn disc(rng: &mut Rng) -> (f32, f32) {
    let (x, y) = rng.f2();
    let r = x.sqrt();
    let a = y * 2.0 * PI;
    (r * a.cos(), r * a.sin())
}

pub fn cosine(rng: &mut Rng) -> (f32, f32, f32) {
    let (x, y) = disc(rng);
    (x, y, (1.0 - x * x - y * y).max(0.0).sqrt())
}

/// Draw a GGX microfacet normal visible to the local incoming direction (Heitz 2018).
pub fn ggx_visible_normal(ve: V, alpha: f32, rng: &mut Rng) -> Option<V> {
    if ve.z <= 1e-4 {
        return None;
    }
    let vh = v(alpha * ve.x, alpha * ve.y, ve.z).norm();
    let tt1 = if vh.z < 0.9999 {
        v(0.0, 0.0, 1.0).cross(vh).norm()
    } else {
        v(1.0, 0.0, 0.0)
    };
    let tt2 = vh.cross(tt1);
    let (x, y) = rng.f2();
    let r = x.sqrt();
    let phi = 2.0 * PI * y;
    let a = r * phi.cos();
    let mut b = r * phi.sin();
    let s = 0.5 * (1.0 + vh.z);
    b = (1.0 - s) * (1.0 - a * a).max(0.0).sqrt() + s * b;
    let nh = tt1 * a + tt2 * b + vh * (1.0 - a * a - b * b).max(0.0).sqrt();
    Some(v(alpha * nh.x, alpha * nh.y, nh.z.max(0.0)).norm())
}

/// Visible-normal reflection: new direction, V.H and Smith G1 of the outgoing direction.
pub fn ggx_sample(ve_w: V, n: V, rough: f32, rng: &mut Rng) -> Option<(V, f32, f32)> {
    let alpha = (rough * rough).max(1e-3);
    let (t1, t2) = basis(n);
    let ve = v(ve_w.dot(t1), ve_w.dot(t2), ve_w.dot(n));
    let ne = ggx_visible_normal(ve, alpha, rng)?;
    let l = ne * (2.0 * ve.dot(ne)) - ve;
    if l.z <= 1e-4 {
        return None;
    }
    let g1 = 2.0 * l.z / (l.z + (alpha * alpha + (1.0 - alpha * alpha) * l.z * l.z).sqrt());
    let vdh = ve.dot(ne).clamp(0.0, 1.0);
    Some((t1 * l.x + t2 * l.y + n * l.z, vdh, g1))
}

pub fn dielectric_event(d: V, h: V, eta: f32, ior: f32, rng: &mut Rng) -> (V, bool) {
    let cosi = (-d).dot(h).clamp(0.0, 1.0);
    let sin2t = eta * eta * (1.0 - cosi * cosi);
    let r0 = ((ior - 1.0) / (ior + 1.0)).powi(2);
    let fr = r0 + (1.0 - r0) * (1.0 - cosi).powi(5);
    if sin2t > 1.0 || rng.f() < fr {
        (reflect(d, h), false)
    } else {
        (
            (d * eta + h * (eta * cosi - (1.0 - sin2t).sqrt())).norm(),
            true,
        )
    }
}

pub fn dielectric_direction(
    d: V,
    n: V,
    ng: V,
    rough: f32,
    eta: f32,
    ior: f32,
    rng: &mut Rng,
) -> (V, bool) {
    if rough < 0.04 {
        return dielectric_event(d, n, eta, ior, rng);
    }
    let (t1, t2) = basis(n);
    let view = -d;
    let ve = v(view.dot(t1), view.dot(t2), view.dot(n));
    let h = ggx_visible_normal(ve, (rough * rough).max(1e-3), rng)
        .map(|m| t1 * m.x + t2 * m.y + n * m.z)
        .filter(|h| h.dot(ng) > 0.0 && view.dot(*h) > 0.0)
        .unwrap_or(n);
    let (out, crossed) = dielectric_event(d, h, eta, ior, rng);
    if (out.dot(ng) < 0.0) != crossed {
        dielectric_event(d, ng, eta, ior, rng)
    } else {
        (out, crossed)
    }
}

/// GGX reflection towards `l`, times the cosine. `rough` is widened a little by the caller so lamps give a clean highlight.
pub fn ggx_eval(n: V, vw: V, l: V, rough: f32, f0: V) -> V {
    let (nl, nv) = (n.dot(l), n.dot(vw).max(1e-3));
    if nl <= 0.0 {
        return ZERO;
    }
    let h = (vw + l).norm();
    let (nh, vh) = (n.dot(h).max(0.0), vw.dot(h).max(0.0));
    let a2 = rough.powi(4).max(1e-6);
    let d = nh * nh * (a2 - 1.0) + 1.0;
    let dd = a2 / (PI * d * d);
    let g =
        0.5 / (nl * (nv * nv * (1.0 - a2) + a2).sqrt() + nv * (nl * nl * (1.0 - a2) + a2).sqrt());
    (f0 + (ONE - f0) * (1.0 - vh).powi(5)) * (dd * g * nl)
}

#[cfg(test)]
mod rough_transmission_tests {
    use super::*;

    #[test]
    fn clear_transmits_straight_while_frosted_scatters_without_becoming_opaque() {
        let n = v(0.0, 0.0, 1.0);
        let mut clear = Rng::new(731);
        let mut frost = Rng::new(731);
        let mut clear_through = 0;
        let mut frost_through = 0;
        let mut frost_spread = 0.0;
        for _ in 0..4096 {
            let (c, ct) = dielectric_direction(-n, n, n, 0.02, 1.0 / 1.5, 1.5, &mut clear);
            let (f, ft) = dielectric_direction(-n, n, n, 0.42, 1.0 / 1.5, 1.5, &mut frost);
            assert_eq!(ct, c.dot(n) < 0.0);
            assert_eq!(ft, f.dot(n) < 0.0);
            assert!((f.len() - 1.0).abs() < 1e-4);
            if ct {
                clear_through += 1;
                assert_eq!(c.x * c.x + c.y * c.y, 0.0);
            }
            if ft {
                frost_through += 1;
                frost_spread += f.x * f.x + f.y * f.y;
            }
        }
        assert!(clear_through > 3500 && frost_through > 3500);
        assert!(frost_spread / frost_through as f32 > 0.002);
    }

    #[test]
    fn grazing_frosted_exit_never_crosses_the_wrong_side() {
        let n = v(0.0, 0.0, 1.0);
        let d = v(1.0, 0.0, -0.05).norm();
        let mut rng = Rng::new(4);
        for _ in 0..1024 {
            let (out, crossed) = dielectric_direction(d, n, n, 0.7, 1.5, 1.5, &mut rng);
            assert_eq!(crossed, out.dot(n) < 0.0);
            assert!((out.len() - 1.0).abs() < 1e-4);
        }
    }
}
