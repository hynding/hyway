use super::SatisfiabilityReason;

/// A statement taken to hold, and why.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SatisfiabilityStep {
    /// The statement, or its opposite.
    pub literal: i32,
    /// Why it is taken to hold.
    pub reason: SatisfiabilityReason,
}
