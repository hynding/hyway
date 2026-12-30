use crate::hyway::writing::item_kinds::SHAPE;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::Written;
use crate::hyway::{type_names, HywayExpression};

/// How a test checks that one value is another.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Comparison {
    /// It asks something of one value: `is nothing`, `is empty`, `is yes`.
    Check,
    /// It compares two lists, or two values with fields, that a failure should show side by side.
    Whole,
    /// It compares two of any other value that a failure should show side by side.
    Plain,
}

/// How a test checks `left is right`.
pub fn comparison(
    scope: &Scope,
    left: &HywayExpression,
    right: &HywayExpression,
) -> Written<Comparison> {
    let is_empty = matches!(right, HywayExpression::Name(name) if name == "empty");
    let checked = [type_names::NOTHING, type_names::YES_OR_NO];
    if is_empty || checked.contains(&type_of(scope, right)?.as_str()) {
        return Ok(Comparison::Check);
    }
    let type_name = type_of(scope, left)?;
    let present = type_names::present(&type_name);
    let item = scope.game.items.get(present);
    let is_whole = type_names::is_list(present) || item.is_some_and(|item| item.kind == SHAPE);
    Ok(if is_whole {
        Comparison::Whole
    } else {
        Comparison::Plain
    })
}
