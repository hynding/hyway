use crate::hyway::HywayExpression;

/// How long the pictures of a page slide for.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageMoving {
    /// The milliseconds, as written.
    pub ms: String,
    /// Whether they are for each cell a picture slides over.
    pub is_per_cell: bool,
    /// What any picture moves under.
    pub condition: Option<HywayExpression>,
}
