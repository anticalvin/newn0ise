//! Heightfield terrain kernels, ported from `src/core/terrain.js`. The JS `Terrain` keeps owning the arrays that
//! rendering, physics and brushes use; these functions fill or read them without allocating.
use n0_math::noise::Noise;
use n0_math::scalar::{clamp, lerp, smooth};

pub const N: usize = 256;
pub const S: f64 = 256.0;
pub const PN: usize = 512;
pub const W: usize = N + 1;
pub const BLANK_H: f64 = 1.2;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Preset {
    Coast = 0,
    Blank = 1,
    City = 2,
    Desert = 3,
    Highlands = 4,
}
impl Preset {
    pub fn from_u8(v: u8) -> Option<Preset> {
        Some(match v {
            0 => Preset::Coast,
            1 => Preset::Blank,
            2 => Preset::City,
            3 => Preset::Desert,
            4 => Preset::Highlands,
            _ => return None,
        })
    }
    pub fn is_biome(self) -> bool {
        matches!(self, Preset::City | Preset::Desert | Preset::Highlands)
    }
}

/// Fill `h` (W*W floats, row = z) for a seed and preset. Does not touch `base` or paint.
/// sqrt(a^2 + b^2): same value as `Math.hypot` to the last bit or two, without libm's overflow-safe (slow) path; our inputs are metres.
#[inline]
fn hyp(a: f64, b: f64) -> f64 {
    (a * a + b * b).sqrt()
}

pub fn generate(seed: i32, preset: Preset, h: &mut [f32]) {
    assert_eq!(h.len(), W * W);
    let (nz, nz2) = (Noise::new(seed), Noise::new(seed.wrapping_add(99)));
    for j in 0..W {
        for i in 0..W {
            let x = (i as f64 / N as f64 - 0.5) * S;
            let z = (j as f64 / N as f64 - 0.5) * S;
            h[j * W + i] = match preset {
                Preset::Blank => {
                    let wob = 1.0 + 0.06 * nz.fbm(x * 0.02 + 4.0, z * 0.02, 2);
                    let e = hyp(x, z) / wob;
                    BLANK_H - 7.6 * smooth(52.0, 92.0, e) + 0.02 * nz.fbm(x * 0.15, z * 0.15, 2)
                }
                Preset::Coast => {
                    let wx = x + 36.0 * nz.fbm(x * 0.006 + 3.1, z * 0.006, 3);
                    let wz = z + 36.0 * nz.fbm(x * 0.006, z * 0.006 + 8.7, 3);
                    let mut d = hyp(wx - 18.0, wz * 1.05) / 112.0;
                    d += 0.55 * (-((wx + 88.0).powi(2) + wz.powi(2)) / (2.0 * 46.0 * 46.0)).exp();
                    let t = 1.0 - smooth(0.16, 1.14, d);
                    let hb = lerp(-6.5, 0.95, smooth(0.0, 0.56, t).powf(0.92));
                    let hills = smooth(0.50, 0.92, t)
                        * (3.0
                            + 24.0
                                * (nz.fbm(x * 0.008, z * 0.008, 5) * 1.3 + 0.2)
                                    .max(0.0)
                                    .powf(1.3)
                            + 7.0 * nz2.fbm(x * 0.02, z * 0.02, 3).abs());
                    let dunes = 0.55
                        * nz2.fbm(x * 0.045 + 5.0, z * 0.045, 3)
                        * smooth(0.38, 0.55, t)
                        * (1.0 - smooth(0.55, 0.80, t))
                        + 0.12 * nz.fbm(x * 0.2, z * 0.2, 2) * smooth(0.4, 0.6, t);
                    hb + hills + dunes
                }
                kind => {
                    let wob = 1.0 + 0.08 * nz.fbm(x * 0.015 + 4.0, z * 0.015, 2);
                    let r = hyp(x, z);
                    let e = r / wob;
                    let open = smooth(14.0, 40.0, r);
                    let v = match kind {
                        Preset::City => {
                            1.6 + 0.6 * smooth(92.0, 104.0, e) * nz.fbm(x * 0.05, z * 0.05, 2)
                        }
                        Preset::Desert => {
                            let ridge = 1.0
                                - nz.fbm(
                                    x * 0.012 + 0.4 * nz2.fbm(x * 0.02, z * 0.02, 2),
                                    z * 0.03,
                                    3,
                                )
                                .abs();
                            let mesa = nz2.fbm(x * 0.009 + 7.0, z * 0.009, 3);
                            2.2 + open
                                * (5.5 * ridge * ridge
                                    + 13.0 * smooth(0.28, 0.34, mesa)
                                    + 2.0 * smooth(0.34, 0.6, mesa))
                                + 0.15 * nz.fbm(x * 0.3, z * 0.3, 2)
                        }
                        _ => {
                            let m = (nz.fbm(x * 0.007, z * 0.007, 5) * 1.25 + 0.25).max(0.0);
                            1.8 + open
                                * (30.0 * m.powf(1.6)
                                    + 4.0 * nz2.fbm(x * 0.025, z * 0.025, 3).abs())
                                + 0.5 * nz.fbm(x * 0.06, z * 0.06, 2)
                        }
                    };
                    lerp(v, -7.0, smooth(96.0, 122.0, e))
                }
            } as f32;
        }
    }
}

/// Bilinear height query, identical to `Terrain.hAt`.
#[inline]
pub fn h_at(h: &[f32], x: f64, z: f64) -> f64 {
    let gx = clamp((x / S + 0.5) * N as f64, 0.0, N as f64 - 1e-3);
    let gz = clamp((z / S + 0.5) * N as f64, 0.0, N as f64 - 1e-3);
    let (i, j) = (gx as usize, gz as usize);
    let (fx, fz) = (gx - i as f64, gz - j as f64);
    let a = j * W + i;
    lerp(
        lerp(h[a] as f64, h[a + 1] as f64, fx),
        lerp(h[a + W] as f64, h[a + W + 1] as f64, fx),
        fz,
    )
}
/// Surface normal by central differences one metre apart, identical to `Terrain.nAt`.
#[inline]
pub fn n_at(h: &[f32], x: f64, z: f64) -> [f64; 3] {
    let e = 1.0;
    let (hl, hr, hd, hu) = (
        h_at(h, x - e, z),
        h_at(h, x + e, z),
        h_at(h, x, z - e),
        h_at(h, x, z + e),
    );
    let (nx, ny, nz) = (hl - hr, 2.0 * e, hd - hu);
    let l = (nx * nx + ny * ny + nz * nz).sqrt();
    [nx / l, ny / l, nz / l]
}

/// Biome paint (R rock, G grass, B sand) over a 512x512 RGBA mask; `paint` is cleared first.
pub fn biome_paint(preset: Preset, h: &[f32], paint: &mut [u8]) {
    assert_eq!(paint.len(), PN * PN * 4);
    paint.fill(0);
    if !preset.is_biome() {
        return;
    }
    for j in 0..PN {
        for i in 0..PN {
            let x = (i as f64 / PN as f64 - 0.5) * S;
            let z = (j as f64 / PN as f64 - 0.5) * S;
            let hh = h_at(h, x, z);
            let up = n_at(h, x, z)[1];
            let o = (j * PN + i) * 4;
            if hh < 1.0 {
                paint[o + 2] = 255;
                continue;
            }
            match preset {
                Preset::Desert => {
                    paint[o + 2] = 255;
                    if hh > 9.0 || up < 0.8 {
                        paint[o] = 230;
                        paint[o + 2] = 40;
                    }
                }
                Preset::Highlands => {
                    if up < 0.78 || hh > 22.0 {
                        paint[o] = 220;
                    } else {
                        paint[o + 1] = 255;
                    }
                }
                _ => paint[o + 1] = 150,
            }
        }
    }
}

/// Ray vs heightfield: 1.5 m steps then 10 bisections, identical to `Terrain.ray`. Returns the hit distance along `d`.
pub fn ray(h: &[f32], o: [f64; 3], d: [f64; 3], max: f64) -> Option<f64> {
    let (mut t, mut prev, mut pv) = (0.0, 0.0, o[1] - h_at(h, o[0], o[2]));
    while t < max {
        t += 1.5;
        let (x, y, z) = (o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
        if x.abs() > S / 2.0 + 4.0 || z.abs() > S / 2.0 + 4.0 {
            if y < 0.0 && d[1] < 0.0 {
                break;
            }
            continue;
        }
        let v = y - h_at(h, x, z);
        if v < 0.0 && pv >= 0.0 {
            let (mut a, mut b) = (prev, t);
            for _ in 0..10 {
                let m = (a + b) / 2.0;
                if o[1] + d[1] * m - h_at(h, o[0] + d[0] * m, o[2] + d[2] * m) > 0.0 {
                    a = m
                } else {
                    b = m
                }
            }
            return Some((a + b) / 2.0);
        }
        prev = t;
        pv = v;
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn presets_have_land_and_sea() {
        for p in [
            Preset::Coast,
            Preset::Blank,
            Preset::City,
            Preset::Desert,
            Preset::Highlands,
        ] {
            let mut h = vec![0f32; W * W];
            generate(101, p, &mut h);
            let (mn, mx) = h
                .iter()
                .fold((f32::MAX, f32::MIN), |(a, b), v| (a.min(*v), b.max(*v)));
            assert!(mn < 0.0 && mx > 0.5, "{p:?} {mn} {mx}");
            assert!(h.iter().all(|v| v.is_finite()));
        }
    }
    #[test]
    fn ray_hits_flat_ground() {
        let mut h = vec![0f32; W * W];
        for v in h.iter_mut() {
            *v = 1.0
        }
        let t = ray(&h, [0.0, 10.0, 0.0], [0.0, -1.0, 0.0], 100.0).unwrap();
        assert!((t - 9.0).abs() < 0.01);
    }
}
