use std::fmt;

/// A YAML document that cannot be read, with the 1-based line and column where reading stopped.
/// Displays as "reason (line:column)", like the message of TypeScript's `YamlError`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct YamlError {
    /// What was wrong, in js-yaml's words.
    pub reason: String,
    /// The line where reading stopped, from 1.
    pub line: usize,
    /// The column where reading stopped, from 1, counted in characters.
    pub column: usize,
}

impl fmt::Display for YamlError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} ({}:{})", self.reason, self.line, self.column)
    }
}

impl std::error::Error for YamlError {}
