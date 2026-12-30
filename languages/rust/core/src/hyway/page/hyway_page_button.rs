use super::{HywayAction, HywayPageInstead, HywayPagePlayed};

/// A button of a page and what it does. One with a picture has `icon <name>`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageButton {
    /// What the player reads.
    pub name: String,
    /// What it has the engine do, or asks of it.
    pub action: HywayAction,
    /// The page's item that makes what the page shows of what the engine gives back.
    pub answer: Option<String>,
    /// The name the page keeps what it was given under until the next action.
    pub kept: Option<String>,
    /// What the engine does for each item of what it gave back.
    pub played: Option<HywayPagePlayed>,
    /// The picture it has under a condition.
    pub instead: Option<HywayPageInstead>,
}
