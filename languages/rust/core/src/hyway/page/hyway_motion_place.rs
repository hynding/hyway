use crate::hyway::HywayExpression;

/// Where a motion goes or starts.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HywayMotionPlace {
    /// The place it goes to.
    To(HywayExpression),
    /// The place it comes from.
    From(HywayExpression),
}
