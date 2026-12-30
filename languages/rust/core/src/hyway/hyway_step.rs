use super::HywayStepLine;

/// One step of a game's `## Steps`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayStep {
    /// The Gherkin word it starts with: `Given`, `When` or `Then`.
    pub word: String,
    /// Its sentence as written, placeholders as `_name_`.
    pub sentence: String,
    /// The lines that say what it means.
    pub lines: Vec<HywayStepLine>,
}
