use core::fmt;
/// Every failure the engine reports to JS. `code()` is stable so the host can branch on it; the message says what failed.
#[derive(Debug, Clone, PartialEq)]
pub enum EngineError {
    BadArgument(&'static str),
    BufferTooSmall { need: usize, have: usize },
    StaleHandle(u32),
    MalformedCommand { offset: usize },
    Decode(String),
    Gpu(String),
}
impl EngineError {
    pub fn code(&self) -> u32 {
        match self {
            Self::BadArgument(_) => 1,
            Self::BufferTooSmall { .. } => 2,
            Self::StaleHandle(_) => 3,
            Self::MalformedCommand { .. } => 4,
            Self::Decode(_) => 5,
            Self::Gpu(_) => 6,
        }
    }
}
impl fmt::Display for EngineError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::BadArgument(m) => write!(f, "bad argument: {m}"),
            Self::BufferTooSmall { need, have } => {
                write!(f, "buffer too small: need {need}, have {have}")
            }
            Self::StaleHandle(h) => write!(f, "stale handle {h}"),
            Self::MalformedCommand { offset } => write!(f, "malformed command at word {offset}"),
            Self::Decode(m) => write!(f, "decode: {m}"),
            Self::Gpu(m) => write!(f, "gpu: {m}"),
        }
    }
}
impl std::error::Error for EngineError {}
