use super::HywayAction;
use crate::hyway::HywayGuard;

/// Something the page has the engine do.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageAction {
    /// What is done.
    pub action: HywayAction,
    /// What it is done under.
    pub guard: Option<HywayGuard>,
}
