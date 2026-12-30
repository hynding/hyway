use super::scope::Scope;
use super::type_of::type_of;
use super::Written;
use crate::hyway::{type_names, HywayExpression, HywayGuardWord};

const EMPTY: &str = "empty";

/// The operation of a language's map that a comparison with `nothing` or `empty`, its `right`
/// side, is, turned round by `unless`; `None` for a comparison of two values.
pub fn state_operation(
    scope: &Scope,
    right: &HywayExpression,
    word: HywayGuardWord,
) -> Written<Option<&'static str>> {
    let is_negated = word == HywayGuardWord::Unless;
    if type_of(scope, right)? == type_names::NOTHING {
        return Ok(Some(if is_negated {
            "{value} is not nothing"
        } else {
            "{value} is nothing"
        }));
    }
    let is_empty = matches!(right, HywayExpression::Name(name) if name == EMPTY);
    Ok(is_empty.then_some(if is_negated {
        "{list} is not empty"
    } else {
        "{list} is empty"
    }))
}
