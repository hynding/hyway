use super::HywayEngineName;

/// What a game file's `## Engine` says a host reads from a game and does to it.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct HywayEngine {
    /// The options a host sets one by one where it cannot hand over a whole shape.
    pub options: Vec<String>,
    /// The phrase of the export that makes a random from a seed; empty when the game draws nothing.
    pub random: String,
    /// Whether what it does hands the events it reports to the host.
    pub is_reporting: bool,
    /// What the host reads.
    pub shows: Vec<HywayEngineName>,
    /// What the host does.
    pub does: Vec<HywayEngineName>,
}
