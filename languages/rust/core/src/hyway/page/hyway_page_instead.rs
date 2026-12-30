use crate::hyway::HywayExpression;

/// The picture a button has while a condition holds.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageInstead {
    /// The picture's name.
    pub picture: String,
    /// What has to hold.
    pub condition: HywayExpression,
}
