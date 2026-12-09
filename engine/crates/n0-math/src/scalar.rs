//! Scalar helpers with the exact semantics of `src/core/util.js`.
#[inline]
pub fn clamp(v: f64, a: f64, b: f64) -> f64 {
    b.min(a.max(v))
}
#[inline]
pub fn lerp(a: f64, b: f64, t: f64) -> f64 {
    a + (b - a) * t
}
#[inline]
pub fn smooth(a: f64, b: f64, x: f64) -> f64 {
    let t = clamp((x - a) / (b - a), 0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}
