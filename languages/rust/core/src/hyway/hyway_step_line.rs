use super::HywayStepLineKind;

/// One line of what a step means.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayStepLine {
    /// The line as written.
    pub text: String,
    /// What it says.
    pub kind: HywayStepLineKind,
}
