use super::{HywayExpression, HywayRule};

/// A call of another phrase, or a field of a value (`x of part`), with the rules under it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayCall {
    /// The phrase that is called.
    pub phrase: String,
    /// The values it is handed.
    pub inputs: Vec<HywayExpression>,
    /// The rules it is handed.
    pub rules: Vec<HywayRule>,
}
