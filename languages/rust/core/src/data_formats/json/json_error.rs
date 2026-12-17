use std::fmt;

/// JSON text that cannot be read, with the character offset where reading stopped.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct JsonError {
    /// What was wrong, as JavaScript's `JSON.parse` would say it.
    pub reason: String,
    /// The character offset where reading stopped, from 0.
    pub position: usize,
}

impl fmt::Display for JsonError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} at position {}", self.reason, self.position)
    }
}

impl std::error::Error for JsonError {}
