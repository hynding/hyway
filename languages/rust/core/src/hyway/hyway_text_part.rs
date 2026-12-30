use super::HywayExpression;

/// A part of a text: its own words, or what stands in braces between them.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HywayTextPart {
    /// Words that stand as they are.
    Words(String),
    /// An expression, whose value takes its place.
    Held(HywayExpression),
}
