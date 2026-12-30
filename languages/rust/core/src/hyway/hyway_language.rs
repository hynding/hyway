/// A language that hyway writes code in.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum HywayLanguage {
    /// TypeScript.
    TypeScript,
    /// Rust.
    Rust,
}

impl HywayLanguage {
    /// The language as hyway files and feature tags name it: `typescript`, `rust`.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::TypeScript => "typescript",
            Self::Rust => "rust",
        }
    }
}
