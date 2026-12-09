//! Frame statistics over a ring of the last 240 frames: average fps, median / p95 / p99 frame time, worst frame, plus the
//! time spent in engine kernels. Fixed-size, allocation-free after construction.
pub const RING: usize = 240;
pub struct FrameStats {
    ring: [f32; RING],
    head: usize,
    filled: usize,
    sorted: [f32; RING],
    pub kernel_ms: f64,
    pub kernel_calls: u64,
    pub frames: u64,
}
impl Default for FrameStats {
    fn default() -> Self {
        Self {
            ring: [0.0; RING],
            head: 0,
            filled: 0,
            sorted: [0.0; RING],
            kernel_ms: 0.0,
            kernel_calls: 0,
            frames: 0,
        }
    }
}
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Summary {
    pub fps: f64,
    pub avg_ms: f64,
    pub median_ms: f64,
    pub p95_ms: f64,
    pub p99_ms: f64,
    pub max_ms: f64,
    pub samples: usize,
}
impl FrameStats {
    pub fn push(&mut self, ms: f64) {
        self.ring[self.head] = ms as f32;
        self.head = (self.head + 1) % RING;
        self.filled = (self.filled + 1).min(RING);
        self.frames += 1;
    }
    pub fn record_kernel(&mut self, ms: f64) {
        self.kernel_ms += ms;
        self.kernel_calls += 1;
    }
    pub fn summary(&mut self) -> Summary {
        let n = self.filled;
        if n == 0 {
            return Summary::default();
        }
        self.sorted[..n].copy_from_slice(&self.ring[..n]);
        self.sorted[..n].sort_by(|a, b| a.total_cmp(b));
        let at = |q: f64| self.sorted[((n as f64 - 1.0) * q).round() as usize] as f64;
        let avg = self.ring[..n].iter().map(|v| *v as f64).sum::<f64>() / n as f64;
        Summary {
            fps: if avg > 0.0 { 1000.0 / avg } else { 0.0 },
            avg_ms: avg,
            median_ms: at(0.5),
            p95_ms: at(0.95),
            p99_ms: at(0.99),
            max_ms: self.sorted[n - 1] as f64,
            samples: n,
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn percentiles() {
        let mut s = FrameStats::default();
        for i in 1..=100 {
            s.push(i as f64);
        }
        let m = s.summary();
        assert_eq!(m.samples, 100);
        assert!((m.median_ms - 50.0).abs() <= 1.0);
        assert!((m.p95_ms - 95.0).abs() <= 1.0);
        assert_eq!(m.max_ms, 100.0);
    }
    #[test]
    fn ring_wraps() {
        let mut s = FrameStats::default();
        for _ in 0..1000 {
            s.push(16.0)
        }
        assert_eq!(s.summary().samples, RING);
    }
}
