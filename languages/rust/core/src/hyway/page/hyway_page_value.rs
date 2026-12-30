use crate::hyway::HywayExpression;

/// A value a page shows beside its board.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageValue {
    /// What stands over it.
    pub label: String,
    /// The value.
    pub source: HywayExpression,
}
