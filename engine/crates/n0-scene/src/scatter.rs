//! Grass scatter, ported from `Grass.scatter` in `src/core/nature.js`. Writes instance matrices (column-major, 16 floats) and
//! colours (3 floats) straight into caller-owned buffers: no per-instance allocation, same random sequence as the JS version.
use crate::terrain::{h_at, n_at, PN};
use n0_math::noise::{Mulberry32, Noise};
use n0_math::scalar::smooth;

pub fn scatter_grass(
    seed: i32,
    blank: bool,
    h: &[f32],
    paint: &[u8],
    max: usize,
    mats: &mut [f32],
    cols: &mut [f32],
) -> usize {
    assert!(mats.len() >= max * 16 && cols.len() >= max * 3);
    let mut rnd = Mulberry32::new(seed.wrapping_add(5));
    let nz = Noise::new(seed.wrapping_add(3));
    let mut n = 0usize;
    let mut z = -124.0f64;
    while z < 124.0 && n < max {
        let mut x = -124.0f64;
        while x < 124.0 && n < max {
            let px = x + rnd.next() * 2.0;
            let pz = z + rnd.next() * 2.0;
            let ht = h_at(h, px, pz);
            let n3 = n_at(h, px, pz);
            let pi = ((px / 256.0 + 0.5) * PN as f64) as i64 as usize;
            let pj = ((pz / 256.0 + 0.5) * PN as f64) as i64 as usize;
            let o = (pj * PN + pi) * 4;
            let green = smooth(1.3, 2.6, ht + nz.fbm(px * 0.03, pz * 0.03, 2) * 1.4)
                * (1.0 - smooth(0.2, 0.34, 1.0 - n3[1]))
                + paint[o + 1] as f64 / 255.0;
            let tuft = if blank {
                0.0
            } else {
                smooth(0.95, 1.5, ht) * smooth(0.3, 0.8, nz.fbm(px * 0.06, pz * 0.06, 2) + 0.55)
            };
            let dens = green.max(tuft * 0.8)
                * (1.0 - paint[o + 2] as f64 / 255.0)
                * (1.0 - paint[o] as f64 / 255.0);
            if rnd.next() > dens * 0.9 || n3[1] < 0.7 || ht < 0.9 {
                x += 2.0;
                continue;
            }
            let s = 0.8 + rnd.next() * 1.0;
            let ang = rnd.next() * 6.28;
            let (sx, sz) = (s * 0.55, s * 0.55);
            let sy = s * (0.35 + rnd.next() * 0.35);
            let (c, sn) = (ang.cos(), ang.sin());
            let m = &mut mats[n * 16..n * 16 + 16];
            // rotation about +Y (three.js column-major compose of position, quaternion(0,y,0), scale)
            m.copy_from_slice(&[
                (c * sx) as f32,
                0.0,
                (-sn * sx) as f32,
                0.0,
                0.0,
                sy as f32,
                0.0,
                0.0,
                (sn * sz) as f32,
                0.0,
                (c * sz) as f32,
                0.0,
                px as f32,
                (ht - 0.03) as f32,
                pz as f32,
                1.0,
            ]);
            let v = 0.7 + rnd.next() * 0.5;
            cols[n * 3] = (v * 0.9) as f32;
            cols[n * 3 + 1] = v as f32;
            cols[n * 3 + 2] = (v * 0.7) as f32;
            n += 1;
            x += 2.0;
        }
        z += 2.0;
    }
    n
}
