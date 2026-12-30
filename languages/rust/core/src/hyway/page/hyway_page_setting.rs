use super::HywayPageRange;
use crate::hyway::{HywayExpression, HywayTextPart};

/// One option the player may start another game with.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPageSetting {
    /// What heads the settings it stands among, "" for nothing.
    pub group: String,
    /// What the player reads.
    pub label: Vec<HywayTextPart>,
    /// The option.
    pub option: String,
    /// The numbers it goes through.
    pub range: Option<HywayPageRange>,
    /// What the box beside a number that may be nothing reads, "" for one that is always there.
    pub without: String,
    /// What it is shown under.
    pub shown: Option<HywayExpression>,
}
