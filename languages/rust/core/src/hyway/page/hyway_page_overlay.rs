use super::HywayPageRow;
use crate::hyway::HywayGuard;

/// What covers a page's board while a choice is one of the words of its rows.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageOverlay {
    /// The choice.
    pub field: String,
    /// What it waits for beside.
    pub guard: Option<HywayGuard>,
    /// What it covers the board with, by the choice's word.
    pub rows: Vec<HywayPageRow>,
}
