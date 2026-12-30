/// A word that works two numbers into one.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HywayMathOperator {
    /// `+`
    Plus,
    /// `-`
    Minus,
    /// `*`
    Times,
    /// `/`
    Over,
    /// `divided down by`: a division rounded down.
    DividedDownBy,
    /// `modulo`: what a division leaves, never below zero.
    Modulo,
}

impl HywayMathOperator {
    /// The operator as a hyway file writes it.
    #[must_use]
    pub fn words(self) -> &'static str {
        match self {
            Self::Plus => "+",
            Self::Minus => "-",
            Self::Times => "*",
            Self::Over => "/",
            Self::DividedDownBy => "divided down by",
            Self::Modulo => "modulo",
        }
    }
}
