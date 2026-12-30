/// A word that compares two numbers.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayComparison {
    /// `<`
    Less,
    /// `<=`
    AtMost,
    /// `>`
    More,
    /// `>=`
    AtLeast,
}

impl HywayComparison {
    /// The comparison as a hyway file writes it, which every language so far writes too.
    #[must_use]
    pub fn symbol(self) -> &'static str {
        match self {
            Self::Less => "<",
            Self::AtMost => "<=",
            Self::More => ">",
            Self::AtLeast => ">=",
        }
    }
}
