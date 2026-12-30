use super::HywayMotionPlace;
use crate::hyway::HywayExpression;

/// What a drawn picture does by itself, as an ending of its `draw` says it: `sliding to` a place,
/// `falling from` one or no more than `bursting`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayMotion {
    /// What it does.
    pub word: String,
    /// Where it goes to or comes from.
    pub place: Option<HywayMotionPlace>,
    /// How many milliseconds it waits first.
    pub after: Option<HywayExpression>,
    /// What has to hold for it.
    pub condition: Option<HywayExpression>,
}
