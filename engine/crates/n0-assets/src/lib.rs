//! Resource management: generational handles (shared by entities and assets), a content-addressed byte store with
//! reference counts, and the sparse height-delta codec used for project saves.
pub mod delta;
pub mod slots;
pub mod store;
pub use slots::{Handle, Slots};
pub use store::ByteStore;
