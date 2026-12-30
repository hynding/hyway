use super::{HywayExpression, HywayGuardWord};

/// A trailing `when` or `unless` and the condition after it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayGuard {
    /// Whether the condition has to hold or must not.
    pub word: HywayGuardWord,
    /// The condition.
    pub condition: HywayExpression,
}
