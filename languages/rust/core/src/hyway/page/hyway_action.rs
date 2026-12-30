use crate::hyway::HywayExpression;

/// What a player has the engine do (`select queue with place`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayAction {
    /// What is done.
    pub phrase: String,
    /// The values it is handed: none where whatever does it brings them itself.
    pub inputs: Vec<HywayExpression>,
}
