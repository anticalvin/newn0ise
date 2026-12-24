//! Finishing: the denoiser, bloom, tone mapping and grading. Works on the averaged light of the whole picture.

use crate::math::*;

/// What the denoiser needs, already averaged per pixel.
pub struct Frame<'a> {
    pub w: usize,
    pub h: usize,
    pub alb: &'a [V],
    pub nrm: &'a [V],
    pub dep: &'a [f32],
}

fn quick_exp(x: f32) -> f32 {
    // (1 + x/16)^16, plenty for a filter weight and several times faster than exp
    let mut t = (1.0 + x * 0.0625).max(0.0);
    t *= t;
    t *= t;
    t *= t;
    t * t
}

const SURE: f32 = 1e8;

/// Pulls a pixel that is far brighter than everything around it down to its neighbours: one lucky path is not a feature.
fn fireflies(w: usize, h: usize, c: &mut [V], var: &mut [f32]) {
    let lum: Vec<f32> = c.iter().map(|x| x.lum()).collect();
    for y in 0..h {
        for x in 0..w {
            let i = y * w + x;
            let (mut a, mut b, mut s, mut n) = (0.0f32, 0.0f32, 0.0, 0.0);
            for yy in y.saturating_sub(1)..(y + 2).min(h) {
                for xx in x.saturating_sub(1)..(x + 2).min(w) {
                    let j = yy * w + xx;
                    if j != i {
                        let l = lum[j];
                        s += l;
                        n += 1.0;
                        if l > a {
                            b = a;
                            a = l;
                        } else if l > b {
                            b = l;
                        }
                    }
                }
            }
            let top = b.max(s / f32::max(n, 1.0) * 2.0) * 1.15 + 1e-4;
            // only where the pixel itself is unsure of its value
            if lum[i] > top && var[i] > 0.01 * lum[i] * lum[i] {
                c[i] = c[i] * (top / lum[i]);
                var[i] = var[i].min(top * top * 0.25);
            }
        }
    }
}

/// Edge-aware a-trous wavelet filter on light with the surface colour divided out (so textures stay sharp), steered by the
/// measured noise of each pixel: a converged pixel is left alone, a noisy one borrows from neighbours on the same surface.
pub fn denoise(f: &Frame, col: &mut Vec<V>, var: &mut Vec<f32>) {
    let (w, h) = (f.w, f.h);
    let base: Vec<V> = f.alb.iter().map(|a| a.vmax(v(0.02, 0.02, 0.02))).collect();
    for i in 0..w * h {
        let b = base[i];
        col[i] = v(col[i].x / b.x, col[i].y / b.y, col[i].z / b.z);
        let l = b.lum();
        var[i] /= l * l;
    }
    fireflies(w, h, col, var);
    let kern = [3.0f32 / 8.0, 1.0 / 4.0, 1.0 / 16.0];
    let mut a = std::mem::take(col);
    let mut b = a.clone();
    let mut va = std::mem::take(var);
    let mut vb = va.clone();
    for level in 0..5 {
        let step = 1i32 << level;
        for y in 0..h as i32 {
            for x in 0..w as i32 {
                let i = y as usize * w + x as usize;
                if f.dep[i] >= SURE {
                    b[i] = a[i];
                    vb[i] = va[i];
                    continue;
                }
                // blur the noise estimate a little: a single pixel does not know its own variance well
                let (mut vs, mut vw) = (0.0, 0.0);
                for dy in -1i32..=1 {
                    for dx in -1i32..=1 {
                        let (xx, yy) = (x + dx, y + dy);
                        if xx < 0 || yy < 0 || xx >= w as i32 || yy >= h as i32 {
                            continue;
                        }
                        let k = 1.0 / (1 << (dx.abs() + dy.abs())) as f32;
                        vs += va[yy as usize * w + xx as usize] * k;
                        vw += k;
                    }
                }
                let (c0, n0, d0) = (a[i], f.nrm[i], f.dep[i]);
                let l0 = c0.lum();
                let sl = 1.0 / (3.2 * (vs / vw).max(0.0).sqrt() + 1e-3 + l0 * 0.006);
                let sd = 1.0 / (d0 * 0.012 * step as f32 + 1e-3);
                let k0 = kern[0] * kern[0];
                let (mut sum, mut ws, mut vsum) = (c0 * k0, k0, va[i] * k0 * k0);
                for dy in -2i32..=2 {
                    let yy = y + dy * step;
                    if yy < 0 || yy >= h as i32 {
                        continue;
                    }
                    for dx in -2i32..=2 {
                        let xx = x + dx * step;
                        if xx < 0 || xx >= w as i32 || (dx | dy) == 0 {
                            continue;
                        }
                        let j = yy as usize * w + xx as usize;
                        let mut dn = n0.dot(f.nrm[j]);
                        if dn <= 0.5 {
                            continue;
                        }
                        for _ in 0..5 {
                            dn *= dn;
                        }
                        let e = (a[j].lum() - l0).abs() * sl + (f.dep[j] - d0).abs() * sd;
                        let wt = kern[dx.unsigned_abs() as usize]
                            * kern[dy.unsigned_abs() as usize]
                            * dn
                            * quick_exp(-e);
                        sum = sum + a[j] * wt;
                        vsum += va[j] * wt * wt;
                        ws += wt;
                    }
                }
                b[i] = sum * (1.0 / ws);
                vb[i] = vsum / (ws * ws);
            }
        }
        std::mem::swap(&mut a, &mut b);
        std::mem::swap(&mut va, &mut vb);
    }
    for i in 0..w * h {
        a[i] = a[i].mul(base[i]);
    }
    *col = a;
    *var = va;
}

/// Fog is smooth, so it gets a wide blur that only respects depth.
pub fn smooth_fog(f: &Frame, vol: &mut Vec<V>) {
    let (w, h) = (f.w as i32, f.h as i32);
    let mut a = std::mem::take(vol);
    for level in 0..5 {
        let step = 1i32 << level;
        for axis in 0..2 {
            let mut b = a.clone();
            for y in 0..h {
                for x in 0..w {
                    let i = (y * w + x) as usize;
                    let d0 = f.dep[i].min(4000.0);
                    let sd = 1.0 / (d0 * 0.08 + 0.05);
                    let (mut s, mut n) = (a[i] * 0.4, 0.4);
                    for (k, wk) in [(-2, 0.1), (-1, 0.2), (1, 0.2), (2, 0.1)] {
                        let (xx, yy) = if axis == 0 {
                            (x + k * step, y)
                        } else {
                            (x, y + k * step)
                        };
                        if xx < 0 || yy < 0 || xx >= w || yy >= h {
                            continue;
                        }
                        let j = (yy * w + xx) as usize;
                        let wt = wk * quick_exp(-(f.dep[j].min(4000.0) - d0).abs() * sd);
                        s = s + a[j] * wt;
                        n += wt;
                    }
                    b[i] = s * (1.0 / n);
                }
            }
            a = b;
        }
    }
    *vol = a;
}

fn half(w: usize, h: usize, c: &[V]) -> (usize, usize, Vec<V>) {
    let (qw, qh) = (w.div_ceil(2), h.div_ceil(2));
    let mut o = Vec::with_capacity(qw * qh);
    for y in 0..qh {
        for x in 0..qw {
            let (x1, y1) = ((x * 2 + 1).min(w - 1), (y * 2 + 1).min(h - 1));
            o.push(
                (c[y * 2 * w + x * 2] + c[y * 2 * w + x1] + c[y1 * w + x * 2] + c[y1 * w + x1])
                    * 0.25,
            );
        }
    }
    (qw, qh, o)
}
fn blur(w: usize, h: usize, c: &[V], wide: usize) -> Vec<V> {
    let k = [0.375f32, 0.25, 0.0625];
    let mut t = vec![ZERO; w * h];
    let mut o = vec![ZERO; w * h];
    for y in 0..h {
        for x in 0..w {
            let mut s = c[y * w + x] * k[0];
            for d in 1..3 {
                s = s
                    + (c[y * w + x.saturating_sub(d * wide)]
                        + c[y * w + (x + d * wide).min(w - 1)])
                        * k[d];
            }
            t[y * w + x] = s;
        }
    }
    for y in 0..h {
        for x in 0..w {
            let mut s = t[y * w + x] * k[0];
            for d in 1..3 {
                s = s + (t[y.saturating_sub(d) * w + x] + t[(y + d).min(h - 1) * w + x]) * k[d];
            }
            o[y * w + x] = s;
        }
    }
    o
}
fn tap(w: usize, h: usize, c: &[V], u: f32, q: f32) -> V {
    let x = (u * w as f32 - 0.5).clamp(0.0, w as f32 - 1.0);
    let y = (q * h as f32 - 0.5).clamp(0.0, h as f32 - 1.0);
    let (xi, yi) = (x as usize, y as usize);
    let (x1, y1) = ((xi + 1).min(w - 1), (yi + 1).min(h - 1));
    let (fx, fy) = (x - xi as f32, y - yi as f32);
    c[yi * w + xi]
        .lerp(c[yi * w + x1], fx)
        .lerp(c[y1 * w + xi].lerp(c[y1 * w + x1], fx), fy)
}

/// Glow in six widths, plus an optional horizontal streak like an anamorphic lens.
pub fn bloom(w: usize, h: usize, col: &mut [V], amount: f32, streak: f32) {
    let bright: Vec<V> = col
        .iter()
        .map(|c| {
            let l = c.lum();
            let k = ((l - 0.85).max(0.0) / l.max(1e-4)).min(1.0);
            let m = c.max_c().max(1.0);
            *c * (k * m.min(24.0) / m)
        })
        .collect();
    let (mut qw, mut qh, mut c) = half(w, h, &bright);
    let mut levels = vec![];
    for _ in 0..6 {
        if qw < 4 || qh < 4 {
            break;
        }
        let b = blur(qw, qh, &c, 1);
        let next = half(qw, qh, &b);
        levels.push((qw, qh, b));
        (qw, qh, c) = next;
    }
    let mut line = None;
    if streak > 0.0 && levels.len() > 2 {
        let (sw, sh, mut s) = (levels[1].0, levels[1].1, levels[1].2.clone());
        for wide in [1, 3, 9] {
            let k = [0.375f32, 0.25, 0.0625];
            let mut t = vec![ZERO; sw * sh];
            for y in 0..sh {
                for x in 0..sw {
                    let mut a = s[y * sw + x] * k[0];
                    for d in 1..3 {
                        a = a
                            + (s[y * sw + x.saturating_sub(d * wide)]
                                + s[y * sw + (x + d * wide).min(sw - 1)])
                                * k[d];
                    }
                    t[y * sw + x] = a;
                }
            }
            s = t;
        }
        line = Some((sw, sh, s));
    }
    let wt = [0.30, 0.24, 0.18, 0.13, 0.09, 0.06];
    for y in 0..h {
        for x in 0..w {
            let (u, q) = ((x as f32 + 0.5) / w as f32, (y as f32 + 0.5) / h as f32);
            let mut s = ZERO;
            for (i, l) in levels.iter().enumerate() {
                s = s + tap(l.0, l.1, &l.2, u, q) * wt[i];
            }
            let mut o = s * (amount * 0.55);
            if let Some(l) = &line {
                o = o + tap(l.0, l.1, &l.2, u, q).mul(v(0.45, 0.7, 1.0)) * (streak * 0.5);
            }
            col[y * w + x] = col[y * w + x] + o;
        }
    }
}

/// Exposure in stops that puts the picture's middle at `key`. Very dark and very bright pixels count for less.
pub fn auto_ev(col: &[V], key: f32) -> f32 {
    let mut l: Vec<f32> = col
        .iter()
        .step_by(3)
        .map(|c| (c.lum().max(1e-5)).log2())
        .collect();
    if l.is_empty() {
        return 0.0;
    }
    l.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let n = l.len();
    let (a, b) = (n * 12 / 100, (n * 94 / 100).max(n * 12 / 100 + 1).min(n));
    let m = l[a..b].iter().sum::<f32>() / (b - a) as f32;
    // black space or a dark stage must not push the lit part of the picture into white
    let hot = l[(n * 92 / 100).min(n - 1)];
    (key.log2() - m)
        .min((key * 9.0).min(1.6).log2() - hot)
        .clamp(-14.0, 14.0)
}

fn aces(c: V) -> V {
    let f = |x: f32| {
        let x = x.max(0.0);
        ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)).clamp(0.0, 1.0)
    };
    v(f(c.x), f(c.y), f(c.z))
}
/// AgX: bright colours fade towards white like film instead of clipping to a primary. Constants as in three.js (MIT).
fn agx(c: V) -> V {
    let m = |a: [f32; 9], c: V| {
        v(
            a[0] * c.x + a[3] * c.y + a[6] * c.z,
            a[1] * c.x + a[4] * c.y + a[7] * c.z,
            a[2] * c.x + a[5] * c.y + a[8] * c.z,
        )
    };
    let c = m(
        [
            0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956,
        ],
        c,
    );
    let c = m(
        [
            0.856_627_2,
            0.137_319,
            0.111_898_2,
            0.095_121_24,
            0.761_242,
            0.076_799_42,
            0.048_251_61,
            0.101_439_04,
            0.811_302_4,
        ],
        c,
    );
    let f = |x: f32| {
        let x = ((x.max(1e-10).log2() + 12.473_93) / 16.5).clamp(0.0, 1.0);
        let (x2, x4) = (x * x, x * x * x * x);
        15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x
            - 0.00232
    };
    let c = m(
        [
            1.127_100_6,
            -0.141_329_76,
            -0.141_329_76,
            -0.110_606_64,
            1.157_823_7,
            -0.110_606_64,
            -0.016_493_94,
            -0.016_493_94,
            1.251_936_4,
        ],
        v(f(c.x), f(c.y), f(c.z)),
    );
    let p = |x: f32| x.max(0.0).powf(2.2);
    let c = m(
        [
            1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187,
        ],
        v(p(c.x), p(c.y), p(c.z)),
    );
    v(
        c.x.clamp(0.0, 1.0),
        c.y.clamp(0.0, 1.0),
        c.z.clamp(0.0, 1.0),
    )
}
/// Khronos PBR neutral: colours stay as picked, only the brightest part bends over. The 3D view uses the same curve.
fn neutral(c: V) -> V {
    let x = c.x.min(c.y).min(c.z);
    let off = if x < 0.08 { x - 6.25 * x * x } else { 0.04 };
    let c = c - v(off, off, off);
    let (peak, start) = (c.max_c(), 0.8 - 0.04);
    if peak < start {
        return c;
    }
    let d = 1.0 - start;
    let new = 1.0 - d * d / (peak + d - start);
    let c = c * (new / peak);
    c.lerp(v(new, new, new), 1.0 - 1.0 / (0.15 * (peak - new) + 1.0))
}
pub fn tone(c: V, mode: u32) -> V {
    match mode {
        3 => neutral(c),
        1 => agx(c),
        2 => v(
            c.x.clamp(0.0, 1.0),
            c.y.clamp(0.0, 1.0),
            c.z.clamp(0.0, 1.0),
        ),
        _ => aces(c),
    }
}
fn srgb(x: f32) -> f32 {
    if x <= 0.003_130_8 {
        x * 12.92
    } else {
        1.055 * x.powf(1.0 / 2.4) - 0.055
    }
}
pub fn to_srgb(x: f32) -> u8 {
    (srgb(x).clamp(0.0, 1.0) * 255.0 + 0.5) as u8
}

/// Grading settings, in the order JavaScript sends them.
pub struct Grade {
    pub vignette: f32,
    pub grain: f32,
    pub contrast: f32,
    pub saturation: f32,
    pub temp: f32,
    pub green: f32,
    pub tone: u32,
    pub fringe: f32,
    pub bars: f32,
    pub shadows: V,
    pub highlights: V,
    pub sharpen: f32,
    pub seed: i32,
    pub fade: f32,
    pub dither: bool,
}

impl Grade {
    /// Exposed light of one pixel to display values: white balance, tone curve, saturation, contrast, split colours.
    pub fn pixel(&self, c: V, vig: f32) -> V {
        let wb = v(
            1.0 + self.temp * 0.22,
            1.0 + self.green * 0.12,
            1.0 - self.temp * 0.26,
        );
        let mut m = tone(c.mul(wb) * (vig * self.fade), self.tone);
        let l = m.lum();
        m = v(l, l, l) + (m - v(l, l, l)) * self.saturation;
        // contrast around middle grey, in display space so blacks do not go negative
        let f = |x: f32| {
            let s = srgb(x.max(0.0));
            (s - 0.5) * self.contrast + 0.5
        };
        let s = v(f(m.x), f(m.y), f(m.z));
        let l = s.lum().clamp(0.0, 1.0);
        s + self.shadows * ((1.0 - l) * (1.0 - l)) + self.highlights * (l * l)
    }
    /// Rows hidden by cinema bars at the top and at the bottom.
    pub fn bar(&self, w: usize, h: usize) -> usize {
        if self.bars > 0.0 {
            ((h as f32 - w as f32 / self.bars) * 0.5).max(0.0) as usize
        } else {
            0
        }
    }
    /// How much light the corners keep; `r2` is 0 in the middle and 1 in a corner.
    pub fn corner(&self, r2: f32) -> f32 {
        1.0 - self.vignette * r2 * r2.min(1.0)
    }
}
pub fn corner_r2(x: usize, y: usize, w: usize, h: usize) -> f32 {
    let (dx, dy) = (
        (x as f32 / w as f32 - 0.5) * 2.0,
        (y as f32 / h as f32 - 0.5) * 2.0,
    );
    (dx * dx + dy * dy) * 0.5
}

/// Exposed linear light in, 8-bit sRGB out.
pub fn finish(w: usize, h: usize, col: &[V], g: &Grade) -> Vec<u8> {
    let mut out = Vec::with_capacity(w * h * 4);
    let bar = g.bar(w, h);
    for y in 0..h {
        for x in 0..w {
            if y < bar || y >= h - bar {
                out.extend_from_slice(&[0, 0, 0, 255]);
                continue;
            }
            let i = y * w + x;
            let (dx, dy) = (
                (x as f32 / w as f32 - 0.5) * 2.0,
                (y as f32 / h as f32 - 0.5) * 2.0,
            );
            let r2 = (dx * dx + dy * dy) * 0.5;
            let mut c = col[i];
            if g.fringe > 0.0 {
                let k = r2 * g.fringe * 0.004;
                let (u, q) = ((x as f32 + 0.5) / w as f32, (y as f32 + 0.5) / h as f32);
                c.x = tap(w, h, col, u - dx * k, q - dy * k).x;
                c.z = tap(w, h, col, u + dx * k, q + dy * k).z;
            }
            if g.sharpen > 0.0 && x > 0 && y > 0 && x + 1 < w && y + 1 < h {
                let a = (col[i - 1] + col[i + 1] + col[i - w] + col[i + w]) * 0.25;
                // work on brightness ratios and cap them, so edges never ring
                let r = ((c.lum() + 0.02) / (a.lum() + 0.02)).clamp(0.6, 1.6);
                c = c * r.powf(g.sharpen);
            }
            let mut m = g.pixel(c, g.corner(r2));
            if g.grain > 0.0 {
                let l = m.lum().clamp(0.0, 1.0);
                let n = (n2(x as f32 * 0.7, y as f32 * 0.7, g.seed)
                    + hash3(x as i32, y as i32, g.seed)
                    - 1.0)
                    * g.grain
                    * 0.13
                    * (1.0 - l * 0.6);
                m = m + v(n, n, n);
            }
            // half a level of noise hides banding in skies
            let d = if g.dither {
                hash3(x as i32, y as i32, g.seed + 17) - 0.5
            } else {
                0.0
            };
            for q in [m.x, m.y, m.z] {
                out.push((q.clamp(0.0, 1.0) * 255.0 + 0.5 + d * 0.9) as u8);
            }
            out.push(255);
        }
    }
    out
}
