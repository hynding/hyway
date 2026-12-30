use crate::hyway::HywayExpression;

/// The numbers a setting goes through.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageRange {
    /// The least of them.
    pub from: HywayExpression,
    /// The greatest of them.
    pub to: HywayExpression,
}
