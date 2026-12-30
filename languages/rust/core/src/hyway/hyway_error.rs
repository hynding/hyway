use std::fmt;

use crate::data_formats::yaml::YamlError;

/// Why a hyway file cannot be read or written out, in the words of TypeScript's `RangeError`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayError {
    /// What was wrong.
    pub message: String,
}

impl HywayError {
    /// An error that says `message`.
    pub(crate) fn new(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
        }
    }
}

impl From<YamlError> for HywayError {
    fn from(error: YamlError) -> Self {
        Self::new(error.to_string())
    }
}

impl fmt::Display for HywayError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}

impl std::error::Error for HywayError {}
