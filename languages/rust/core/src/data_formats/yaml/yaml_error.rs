use std::fmt;

/// A YAML document that cannot be read, with the 1-based line and column where reading stopped.
/// Displays as "reason (line:column)", like the message of TypeScript's `YamlError`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct YamlError {
    pub reason: String,
    pub line: usize,
    pub column: usize,
}

impl fmt::Display for YamlError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} ({}:{})", self.reason, self.line, self.column)
    }
}

impl std::error::Error for YamlError {}
