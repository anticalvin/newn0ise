//! Procedural surfaces as ordinary images, so the same materials work in a real-time renderer (three.js in 3D and Core).

use crate::material::*;
use crate::math::*;
use crate::sky::Sky;
use std::f32::consts::PI;
use wasm_bindgen::prelude::*;

fn srgb(c: f32) -> u8 {
    let c = c.clamp(0.0, 1.0);
    let s = if c <= 0.003_130_8 {
        c * 12.92
    } else {
        1.055 * c.powf(1.0 / 2.4) - 0.055
    };
    (s * 255.0 + 0.5) as u8
}
fn unit(c: f32) -> u8 {
    (c.clamp(0.0, 1.0) * 255.0 + 0.5) as u8
}

/// One square of a material that repeats without a seam. `metres` is its side, `floor` reads it as ground instead of wall.
/// Returns four RGBA images of `size` x `size` after each other: colour (sRGB), normal, occlusion/roughness/metalness, glow
/// (sRGB, divided by its peak), then the peak as one little-endian f32.
#[wasm_bindgen]
pub fn bake_material(mat: &[f32], size: usize, metres: f32, floor: bool, wet: f32) -> Vec<u8> {
    let m = Mat::long(mat);
    let size = size.clamp(8, 2048);
    let side = metres / m.scale;
    let fp = side / size as f32;
    let read = |x: f32, y: f32| {
        let (u, w) = (x * side, y * side);
        let at = At {
            p: if m.kind == 9 {
                // bark goes once around the trunk
                let a = x * 2.0 * PI;
                v(a.cos(), w + 2.0, a.sin())
            } else if floor {
                v(u, 0.0, w)
            } else {
                v(u, w + 2.0, 0.0)
            },
            n: if floor {
                v(0.0, 1.0, 0.0)
            } else {
                v(0.0, 0.0, 1.0)
            },
            u,
            w,
            fp,
            seed: 0.5,
            view: v(0.0, 0.0, 1.0),
            lit: 0.0,
            time: 0.0,
        };
        let mut l = look(&m, &at, true);
        if wet > 0.0 && m.wet > 0.0 {
            soak(&mut l, &at, wet * m.wet);
        }
        l
    };
    // the last fifth fades into the strip before the first column or row, so opposite edges meet
    let band = 0.2;
    let blend = |a: Look, b: Look, k: f32| Look {
        a: a.a.lerp(b.a, k),
        r: mix(a.r, b.r, k),
        m: mix(a.m, b.m, k),
        h: mix(a.h, b.h, k),
        e: a.e.lerp(b.e, k),
        coat: mix(a.coat, b.coat, k),
    };
    let px: Vec<Look> = (0..size * size)
        .map(|i| {
            let (x, y) = (
                ((i % size) as f32 + 0.5) / size as f32,
                ((i / size) as f32 + 0.5) / size as f32,
            );
            let (kx, ky) = (smooth(1.0 - band, 1.0, x), smooth(1.0 - band, 1.0, y));
            let row = |y: f32| {
                let a = read(x, y);
                if kx > 0.0 {
                    blend(a, read(x - 1.0, y), kx)
                } else {
                    a
                }
            };
            let a = row(y);
            if ky > 0.0 {
                blend(a, row(y - 1.0), ky)
            } else {
                a
            }
        })
        .collect();
    let peak = px.iter().fold(0.0f32, |p, l| p.max(l.e.max_c()));
    let low = px.iter().fold(1e9f32, |p, l| p.min(l.h));
    let high = px.iter().fold(-1e9f32, |p, l| p.max(l.h));
    let n = size * size * 4;
    let mut out = vec![255u8; n * 4 + 4];
    let step = 2.0 * metres / size as f32;
    for y in 0..size {
        for x in 0..size {
            let i = y * size + x;
            let l = &px[i];
            let h =
                |dx: usize, dy: usize| px[((y + dy) % size) * size + (x + dx) % size].h * m.scale;
            let lim = |d: f32| (d / step * m.bump).clamp(-2.0, 2.0);
            let (hx, hy) = (lim(h(1, 0) - h(size - 1, 0)), lim(h(0, 1) - h(0, size - 1)));
            let nn = v(-hx, -hy, 1.0).norm();
            let o = i * 4;
            out[o] = srgb(l.a.x);
            out[o + 1] = srgb(l.a.y);
            out[o + 2] = srgb(l.a.z);
            out[n + o] = unit(nn.x * 0.5 + 0.5);
            out[n + o + 1] = unit(nn.y * 0.5 + 0.5);
            out[n + o + 2] = unit(nn.z * 0.5 + 0.5);
            let deep = (high - l.h) / (high - low).max(0.004);
            out[2 * n + o] = unit(1.0 - 0.45 * deep * deep);
            out[2 * n + o + 1] = unit(l.r);
            out[2 * n + o + 2] = unit(l.m);
            let e = if peak > 0.0 { l.e * (1.0 / peak) } else { ZERO };
            out[3 * n + o] = srgb(e.x);
            out[3 * n + o + 1] = srgb(e.y);
            out[3 * n + o + 2] = srgb(e.z);
        }
    }
    out[n * 4..].copy_from_slice(&peak.to_le_bytes());
    out
}

/// The sky of `set_atmosphere` as an equirectangular picture, RGBA floats in linear light, first row straight down,
/// followed by the sun's light (rgb) and the average sky (rgb).
#[wasm_bindgen]
pub fn sky_map(p: &[f32], w: usize, h: usize) -> Vec<f32> {
    let mut sky = Sky::new();
    if p.len() >= 22 {
        sky.atmosphere(p);
    }
    let mut out = Vec::with_capacity(w * h * 4 + 6);
    for y in 0..h {
        let el = ((y as f32 + 0.5) / h as f32 - 0.5) * PI;
        for x in 0..w {
            let az = ((x as f32 + 0.5) / w as f32 - 0.5) * 2.0 * PI;
            let c = sky.color(v(el.cos() * az.cos(), el.sin(), el.cos() * az.sin()), true);
            out.extend_from_slice(&[c.x.min(60.0), c.y.min(60.0), c.z.min(60.0), 1.0]);
        }
    }
    for c in [sky.sun_col, sky.amb] {
        out.extend_from_slice(&[c.x, c.y, c.z]);
    }
    out
}

/// Linear colour of a material at points in the world (3 floats each), for land whose colour follows height and slope.
#[wasm_bindgen]
pub fn material_colors(mat: &[f32], pos: &[f32], nrm: &[f32]) -> Vec<f32> {
    let m = Mat::long(mat);
    let mut out = Vec::with_capacity(pos.len());
    for (p, n) in pos.chunks_exact(3).zip(nrm.chunks_exact(3)) {
        let (p, n) = (v(p[0], p[1], p[2]) * (1.0 / m.scale), v(n[0], n[1], n[2]));
        let l = look(
            &m,
            &At {
                p,
                n,
                u: p.x,
                w: p.z,
                fp: 0.5,
                seed: 0.5,
                view: v(0.0, 0.0, 1.0),
                lit: 0.0,
                time: 0.0,
            },
            false,
        );
        out.extend_from_slice(&[l.a.x, l.a.y, l.a.z]);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_baked_square_repeats_and_keeps_its_colour() {
        let mut m = [0.0f32; STRIDE];
        m[..18].copy_from_slice(&[
            0.5, 0.2, 0.1, 0.0, 0.8, 0.0, 0.0, 0.0, 0.0, 0.0, 1.5, 3.0, 0.3, 0.1, 0.05, 1.0, 1.0,
            0.3,
        ]);
        m[18..22].fill(-1.0);
        let s = 64;
        let b = bake_material(&m, s, 1.38, false, 0.0);
        assert_eq!(b.len(), s * s * 16 + 4);
        let at = |x: usize, y: usize| b[(y * s + x) * 4] as i32;
        let (mut seam, mut inside) = (0, 0);
        for y in 0..s {
            seam += (at(0, y) - at(s - 1, y)).abs();
            inside += (at(20, y) - at(21, y)).abs();
        }
        assert!(seam <= inside * 3 + 200, "seam {seam}, inside {inside}");
        let mean: i32 = (0..s * s).map(|i| b[i * 4] as i32).sum::<i32>() / (s * s) as i32;
        assert!((90..220).contains(&mean), "{mean}");
    }
}
