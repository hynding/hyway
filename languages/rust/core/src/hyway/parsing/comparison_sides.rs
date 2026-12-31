use super::captures::{captures, Part};
use crate::hyway::HywayComparison;

/// A word that compares two values.
#[derive(Debug, Clone, Copy)]
pub enum Comparator {
    /// `is not`
    IsNot,
    /// `is`
    Is,
    /// `<`, `<=`, `>`, `>=` or `is about`
    Order(HywayComparison),
    /// `has`
    Has,
}

/// The two sides of a text around the word that compares them.
pub struct ComparisonSides<'t> {
    pub left: &'t str,
    pub right: &'t str,
    pub comparator: Comparator,
}

/// The comparators in the order they are looked for, a longer one before one it starts with.
const COMPARATORS: [(&str, Comparator); 8] = [
    (" is not ", Comparator::IsNot),
    (" is about ", Comparator::Order(HywayComparison::About)),
    (" is ", Comparator::Is),
    (" <= ", Comparator::Order(HywayComparison::AtMost)),
    (" < ", Comparator::Order(HywayComparison::Less)),
    (" >= ", Comparator::Order(HywayComparison::AtLeast)),
    (" > ", Comparator::Order(HywayComparison::More)),
    (" has ", Comparator::Has),
];

/// The two sides of `text` around the word that compares them, and that word; `None` when it has
/// none.
pub fn comparison_sides(text: &str) -> Option<ComparisonSides<'_>> {
    COMPARATORS.iter().find_map(|(words, comparator)| {
        let pattern = [Part::Shortest, Part::Is(words), Part::Longest];
        let [left, right] = captures(&pattern, text)?;
        Some(ComparisonSides {
            left,
            right,
            comparator: *comparator,
        })
    })
}
