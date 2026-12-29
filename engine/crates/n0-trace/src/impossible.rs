//! Light that breaks its own laws on purpose. Nothing here costs or changes anything until it is asked for.
//!
//! - a copy can be seen by some rays only, so a body, its shadow and its reflection can be three different things
//! - every pixel can look at its own moment, and shadows and mirrors can lag behind the body or run ahead of it
//! - sunlight can land as print dots that live in the world and wrap around things

use crate::math::*;
use std::f32::consts::PI;

pub const CAMERA: u32 = 1;
pub const MIRROR: u32 = 2;
pub const SHADOW: u32 = 4;
pub const BOUNCE: u32 = 8;
pub const ALL: u32 = 15;

/// May a ray of this `kind` that left a copy with bits `me` meet a copy with bits `rays`? Inside a group only equal copies meet:
/// a body still shades itself, and never stands in the shadow of its own stand-in.
#[inline(always)]
pub fn meets(rays: u32, kind: u32, me: u32) -> bool {
    if rays >> 4 != 0 && rays >> 4 == me >> 4 {
        rays == me
    } else {
        rays & kind != 0
    }
}

/// `p` turned around the axis of `spin` by its length times `k`.
pub fn turn(p: V, spin: V, k: f32) -> V {
    let a = spin.len();
    if a < 1e-9 {
        return p;
    }
    let (x, (s, c)) = (spin * (1.0 / a), (a * k).sin_cos());
    p * c + x.cross(p) * s + x * (x.dot(p) * (1.0 - c))
}

#[derive(Clone, Copy)]
pub struct Clock {
    pub kind: u32,
    pub turns: f32,
    pub phase: f32,
    pub amount: f32,
    pub blur: f32,
}

pub struct Odd {
    pub next_rays: u32,
    /// first copy of the last `add_instances`
    pub last: usize,
    pub clock: Option<Clock>,
    pub map: Option<(usize, usize, Vec<f32>)>,
    pub mirror: f32,
    pub shadow: f32,
    pub screen: f32,
}

impl Default for Odd {
    fn default() -> Odd {
        Odd {
            next_rays: ALL,
            last: 0,
            clock: None,
            map: None,
            mirror: 0.0,
            shadow: 0.0,
            screen: 0.0,
        }
    }
}

impl Odd {
    /// The furthest any ray gets from the middle of the shutter.
    pub fn reach(&self) -> f32 {
        self.clock.map_or(0.5, |c| (c.amount.abs() + c.blur) * 0.5)
            + self.mirror.abs()
            + self.shadow.abs()
    }

    /// When the pixel at `sx, sy` (-1..1, up is positive) looks. `t` is its random place in the shutter, -0.5..0.5.
    pub fn moment(&self, t: f32, sx: f32, sy: f32, aspect: f32) -> f32 {
        let Some(c) = self.clock else {
            return t;
        };
        // 0 at one end and 1 at the other
        let u = match c.kind {
            1 => (1.0 - sy) * 0.5,
            2 => (sx + 1.0) * 0.5,
            3 => ((sx * aspect).hypot(sy) / aspect.hypot(1.0)).min(1.0),
            4 => (sy.atan2(sx * aspect) / (2.0 * PI)).rem_euclid(1.0),
            _ => {
                let k = self
                    .map
                    .as_ref()
                    .map_or(0.5, |m| sample(m, (sx + 1.0) * 0.5, (1.0 - sy) * 0.5));
                return (k.clamp(0.0, 1.0) - 0.5) * c.amount + t * c.blur;
            }
        }
        .clamp(0.0, 1.0);
        let w = if c.turns == 0.0 {
            (u + c.phase).rem_euclid(1.0 + 1e-6) - 0.5
        } else {
            0.5 * ((u * c.turns + c.phase) * 2.0 * PI).sin()
        };
        w * c.amount + t * c.blur
    }

    /// How strong the sun is at `p`: 0 between the dots, and inside them as much more as keeps the average.
    /// The dots lie across the beam, so they stretch over slopes and never show a seam.
    pub fn ink(&self, p: V, sun: V, facing: f32) -> f32 {
        if self.screen <= 0.0 {
            return 1.0;
        }
        // brighter surfaces get bigger dots; past this size they would touch
        let share = 0.06 + 0.66 * facing.clamp(0.0, 1.0);
        let (a, b) = basis_of(sun);
        // the classic 45 degree screen
        let k = std::f32::consts::FRAC_1_SQRT_2 / self.screen;
        let (x, y) = (p.dot(a), p.dot(b));
        let cell = |q: f32| q - q.floor() - 0.5;
        let (u, w) = (cell((x + y) * k), cell((x - y) * k));
        if (u * u + w * w) * PI < share {
            1.0 / share
        } else {
            0.0
        }
    }
}

fn basis_of(n: V) -> (V, V) {
    let up = if n.y.abs() > 0.99 {
        v(0.0, 0.0, 1.0)
    } else {
        v(0.0, 1.0, 0.0)
    };
    let a = up.cross(n).norm();
    (a, n.cross(a))
}

/// A painted map read between its cells.
fn sample((w, h, d): &(usize, usize, Vec<f32>), u: f32, y: f32) -> f32 {
    let (x, y) = (
        (u * *w as f32 - 0.5).clamp(0.0, *w as f32 - 1.0),
        (y * *h as f32 - 0.5).clamp(0.0, *h as f32 - 1.0),
    );
    let (i, j) = (x as usize, y as usize);
    let (i2, j2) = ((i + 1).min(w - 1), (j + 1).min(h - 1));
    let (a, b) = (x - i as f32, y - j as f32);
    let at = |i: usize, j: usize| d[j * w + i];
    (at(i, j) * (1.0 - a) + at(i2, j) * a) * (1.0 - b)
        + (at(i, j2) * (1.0 - a) + at(i2, j2) * a) * b
}
