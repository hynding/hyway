/// How JSON text is written.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct JsonOptions {
    /// Spaces per indentation level, from 0 (one line) to 10. Default 2.
    pub indent: usize,
}

/// Spaces per indentation level when none is given.
pub const DEFAULT_JSON_INDENT: usize = 2;

impl Default for JsonOptions {
    fn default() -> Self {
        Self {
            indent: DEFAULT_JSON_INDENT,
        }
    }
}
