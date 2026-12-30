use super::HywayAction;

/// The button of an overlay.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageRowButton {
    /// What the player reads.
    pub name: String,
    /// What it has the engine do.
    pub action: HywayAction,
}
