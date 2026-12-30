use super::expressions::read_names;
use super::scope::Scope;
use crate::hyway::{HywayExpression, HywayInput};

/// How Rust writes a type it takes as a borrow it changes, as it does a source of randomness.
const CHANGED: &str = "&mut ";

/// Whether a value of the type is one that each use changes, wherever it is written.
pub fn is_changed_by_use(scope: &Scope, type_name: &str) -> bool {
    let item = scope.game.items.get(type_name);
    let wrapped = item.and_then(|item| item.wraps.get("rust"));
    let written = wrapped.and_then(|wrapped| wrapped.written_as.as_ref());
    written.is_some_and(|written| written.starts_with(CHANGED))
}

/// Whether the value draws from an input that each draw changes, so that it matters when it is
/// made.
pub fn is_drawing(scope: &Scope, value: &HywayExpression) -> bool {
    let read = read_names(value);
    let is_drawn = |input: &HywayInput| {
        read.contains(&input.name.as_str()) && is_changed_by_use(scope, &input.type_name)
    };
    scope.item.inputs.iter().any(is_drawn)
}
