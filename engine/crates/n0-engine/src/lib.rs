//! Engine core: the frame clock and fixed-step scheduler, frame statistics, the batched command and event queues, error
//! types, and the `Engine` that owns the scene and the reusable buffers the JS side reads through typed-array views.
//! No platform code lives here, so a native desktop build reuses it unchanged.
pub mod clock;
pub mod command;
pub mod engine;
pub mod error;
pub mod stats;
pub use engine::Engine;
pub use error::EngineError;
