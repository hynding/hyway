use super::{HywayExpression, HywaySentence};

/// One branch of a `when` block.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayBranch {
    /// The condition after `when` or `otherwise when`; `None` for a plain `otherwise`.
    pub condition: Option<HywayExpression>,
    /// The sentences under it.
    pub sentences: Vec<HywaySentence>,
}
