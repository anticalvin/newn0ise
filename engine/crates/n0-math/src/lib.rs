// approx_constant: 6.2831853 and 1.4142 are written exactly as util.js writes them, so noise is bit-compatible with JS.
#![allow(clippy::approx_constant, clippy::should_implement_trait)]
//! Math for the engine: deterministic RNG and gradient noise (bit-compatible with `src/core/util.js`),
//! scalar helpers, and TRS transforms.
pub mod noise;
pub mod scalar;
pub use glam;
