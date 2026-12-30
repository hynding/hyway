use crate::hyway::HywayExpression;

/// The pose a drawn picture is in.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPosed {
    /// The pose.
    pub pose: HywayExpression,
    /// How many ticks it has been in it for.
    pub ticks: HywayExpression,
}
