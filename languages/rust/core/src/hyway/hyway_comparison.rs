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
    /// `is about`
    About,
}

impl HywayComparison {
    /// The comparison as a hyway file writes it; every language so far writes the symbols too.
    #[must_use]
    pub fn symbol(self) -> &'static str {
        match self {
            Self::Less => "<",
            Self::AtMost => "<=",
            Self::More => ">",
            Self::AtLeast => ">=",
            Self::About => "is about",
        }
    }
}
