//! Frame clock: converts wall-clock frame deltas into a clamped variable delta and a number of fixed simulation steps.
//! The accumulator is capped (spiral-of-death guard) so a long stall never causes a burst of catch-up steps.
pub struct Clock {
    pub fixed_dt: f64,
    pub max_frame: f64,
    pub max_steps: u32,
    acc: f64,
    pub time: f64,
    pub frame: u64,
}
impl Clock {
    pub fn new(fixed_hz: f64) -> Self {
        Self {
            fixed_dt: 1.0 / fixed_hz,
            max_frame: 0.25,
            max_steps: 5,
            acc: 0.0,
            time: 0.0,
            frame: 0,
        }
    }
    /// Advance by a raw delta in seconds. Returns `(clamped dt, fixed steps to run, interpolation alpha)`.
    pub fn advance(&mut self, raw_dt: f64) -> (f64, u32, f64) {
        let dt = if raw_dt.is_finite() {
            raw_dt.clamp(0.0, self.max_frame)
        } else {
            0.0
        };
        self.time += dt;
        self.frame += 1;
        self.acc += dt;
        let mut steps = 0;
        while self.acc >= self.fixed_dt && steps < self.max_steps {
            self.acc -= self.fixed_dt;
            steps += 1;
        }
        if steps == self.max_steps {
            self.acc = self.acc.min(self.fixed_dt);
        }
        (dt, steps, self.acc / self.fixed_dt)
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn steps_and_spiral_guard() {
        let mut c = Clock::new(60.0);
        let (_, s, _) = c.advance(1.0 / 30.0);
        assert_eq!(s, 2);
        let (dt, s, a) = c.advance(10.0);
        assert_eq!(dt, 0.25);
        assert_eq!(s, 5);
        assert!(a <= 1.0);
        assert_eq!(c.advance(f64::NAN).0, 0.0);
    }
}
