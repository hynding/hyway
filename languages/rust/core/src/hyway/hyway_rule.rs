use super::{HywayExpression, HywayGuardWord};

/// A rule handed to the call above it: `where _point_ is open when ice of point`, or
/// `where next node of _node_, _step_ is node + step`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayRule {
    /// The input it is handed as.
    pub name: String,
    /// The names it gives what it is asked about.
    pub items: Vec<String>,
    /// With a word, the value is the condition it answers by; without one, what it gives.
    pub word: Option<HywayGuardWord>,
    /// The condition it answers by, or what it gives.
    pub value: Box<HywayExpression>,
}
