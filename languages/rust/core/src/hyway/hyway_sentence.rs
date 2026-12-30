use super::{HywayGuard, HywaySentenceKind};

/// One sentence of an item's logic.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywaySentence {
    /// The sentence as written.
    pub text: String,
    /// Its trailing `when` or `unless`.
    pub guard: Option<HywayGuard>,
    /// What it says.
    pub kind: HywaySentenceKind,
}
