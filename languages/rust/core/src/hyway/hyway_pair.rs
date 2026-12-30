use super::HywayExpression;

/// One `name -> value` of a new value's fields or of what an event carries.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayPair {
    /// The field's name.
    pub name: String,
    /// The field's value.
    pub value: HywayExpression,
}
