use super::HywayPageCard;
use crate::hyway::HywayGuard;

/// The cards under the text of a page's overlay.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageGuide {
    /// What it is shown under.
    pub guard: Option<HywayGuard>,
    /// Its cards in order.
    pub cards: Vec<HywayPageCard>,
}
