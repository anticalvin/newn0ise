//! Ambient kernels for the room and launcher: drifting dust motes and ray-vs-box hit testing.
//! The state lives in WebAssembly memory; JS reads the dust positions through a typed-array view and calls `step` once per frame.
use n0_math::noise::Mulberry32;

/// Dust motes in a box. Positions are xyz triples; each mote has a phase that drives its drift.
/// The motion is the one the Three.js room used (`src/room/extras.js`), so both paths look the same.
pub struct Dust {
    pos: Vec<f32>,
    phase: Vec<f32>,
    min: [f32; 3],
    max: [f32; 3],
    respawn_y: f32,
    floor_y: f32,
}

impl Dust {
    pub fn new(
        count: usize,
        seed: i32,
        min: [f32; 3],
        max: [f32; 3],
        floor_y: f32,
        respawn_y: f32,
    ) -> Dust {
        let mut r = Mulberry32::new(seed);
        let mut pos = Vec::with_capacity(count * 3);
        let mut phase = Vec::with_capacity(count);
        for _ in 0..count {
            for k in 0..3 {
                pos.push(min[k] + (max[k] - min[k]) * (r.next() as f32));
            }
            phase.push((r.next() as f32) * std::f32::consts::TAU);
        }
        Dust {
            pos,
            phase,
            min,
            max,
            respawn_y,
            floor_y,
        }
    }
    pub fn len(&self) -> usize {
        self.phase.len()
    }
    pub fn is_empty(&self) -> bool {
        self.phase.is_empty()
    }
    pub fn positions(&self) -> &[f32] {
        &self.pos
    }
    pub fn bounds(&self) -> ([f32; 3], [f32; 3]) {
        (self.min, self.max)
    }
    /// Advance every mote by `dt` seconds (the JS version ran per frame at ~60 Hz with constants tuned for that rate, so the
    /// per-frame offsets are scaled by `dt * 60`).
    pub fn step(&mut self, dt: f32) {
        let k = (dt * 60.0).clamp(0.0, 6.0);
        for i in 0..self.phase.len() {
            self.phase[i] += dt * 0.3;
            let p = self.phase[i];
            let o = i * 3;
            self.pos[o] += (p * 1.3).sin() * 0.0004 * k;
            self.pos[o + 1] += ((p).sin() * 0.0003 - 0.00008) * k;
            self.pos[o + 2] += (p * 0.9).cos() * 0.0004 * k;
            if self.pos[o + 1] < self.floor_y {
                self.pos[o + 1] = self.respawn_y;
            }
        }
    }
}

/// Slab test of a ray against one axis-aligned box. Returns the entry distance, or None.
#[inline]
pub fn ray_aabb(o: [f32; 3], d: [f32; 3], min: [f32; 3], max: [f32; 3]) -> Option<f32> {
    let (mut t0, mut t1) = (0.0f32, f32::INFINITY);
    for a in 0..3 {
        if d[a].abs() < 1e-9 {
            if o[a] < min[a] || o[a] > max[a] {
                return None;
            }
        } else {
            let inv = 1.0 / d[a];
            let (mut a0, mut a1) = ((min[a] - o[a]) * inv, (max[a] - o[a]) * inv);
            if a0 > a1 {
                std::mem::swap(&mut a0, &mut a1);
            }
            t0 = t0.max(a0);
            t1 = t1.min(a1);
            if t0 > t1 {
                return None;
            }
        }
    }
    Some(t0)
}

/// Hit test a ray against `boxes` (min xyz, max xyz per box, world space). Writes the indices of the boxes that were hit
/// into `out`, nearest first, and returns how many. JS then runs the precise triangle test only on those few objects.
pub fn pick_boxes(o: [f32; 3], d: [f32; 3], boxes: &[f32], out: &mut Vec<u32>) -> usize {
    let mut hits: Vec<(f32, u32)> = Vec::new();
    for (i, b) in boxes.as_chunks::<6>().0.iter().enumerate() {
        if let Some(t) = ray_aabb(o, d, [b[0], b[1], b[2]], [b[3], b[4], b[5]]) {
            hits.push((t, i as u32));
        }
    }
    hits.sort_by(|a, b| a.0.total_cmp(&b.0));
    out.clear();
    out.extend(hits.iter().map(|h| h.1));
    out.len()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ray_hits_and_misses() {
        assert!(
            ray_aabb([0.0, 0.0, -5.0], [0.0, 0.0, 1.0], [-1.0; 3], [1.0; 3]).unwrap() - 4.0 < 1e-5
        );
        assert!(ray_aabb([3.0, 0.0, -5.0], [0.0, 0.0, 1.0], [-1.0; 3], [1.0; 3]).is_none());
        assert!(ray_aabb([0.0, 0.0, -5.0], [0.0, 0.0, -1.0], [-1.0; 3], [1.0; 3]).is_none());
    }
    #[test]
    fn pick_orders_by_distance() {
        let boxes = [
            -1.0, -1.0, 4.0, 1.0, 1.0, 6.0, -1.0, -1.0, 1.0, 1.0, 1.0, 2.0, 9.0, 9.0, 9.0, 10.0,
            10.0, 10.0,
        ];
        let mut out = Vec::new();
        assert_eq!(pick_boxes([0.0; 3], [0.0, 0.0, 1.0], &boxes, &mut out), 2);
        assert_eq!(out, vec![1, 0]);
    }
    #[test]
    fn dust_stays_finite_and_respawns() {
        let mut d = Dust::new(64, 7, [-1.0, 0.3, -1.0], [1.0, 2.7, 1.0], 0.2, 2.7);
        for _ in 0..600 {
            d.step(1.0 / 60.0);
        }
        assert!(d.positions().iter().all(|v| v.is_finite()));
        assert!(d.positions().chunks(3).all(|p| p[1] >= 0.19));
        assert_eq!(d.len(), 64);
    }
}
