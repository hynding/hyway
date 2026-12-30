use super::HywayPagePace;
use crate::hyway::HywayExpression;

/// What a page's `ticks` says.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageClock {
    /// How its ticks follow each other.
    pub pace: HywayPagePace,
    /// The milliseconds between two ticks, or the ticks in a second.
    pub amount: HywayExpression,
    /// What it runs under; it always runs without one.
    pub condition: Option<HywayExpression>,
}
