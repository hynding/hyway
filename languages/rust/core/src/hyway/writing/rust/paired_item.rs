use super::{LENGTH, PLACED_ITEM};
use crate::hyway::writing::reference::{reference, Owner};
use crate::hyway::writing::scope::Scope;
use crate::hyway::{HywayExpression, HywaySentence, HywaySentenceKind as Kind};
use HywayExpression as E;

/// The `let` at the top of a block that names the item at each place of a list, and the list.
#[derive(Debug, Clone, Copy)]
pub struct PairedItem<'s> {
    pub name: &'s str,
    /// The `let`'s value: the item at the place.
    pub value: &'s HywayExpression,
    pub list: &'s HywayExpression,
}

/// The name of the list a run goes through, as `0 up to length of list` does.
fn counted_name(list: &HywayExpression) -> Option<&str> {
    let E::Range { from, to } = list else {
        return None;
    };
    match (&**from, &**to) {
        (E::Number(start), E::Call(call)) if start == "0" && call.phrase == LENGTH => {
            match call.inputs.first()? {
                E::Name(name) => Some(name),
                _ => None,
            }
        }
        _ => None,
    }
}

/// The list a value is the item at the place called `place` of, when its name is `counted`.
fn list_at<'s>(
    value: &'s HywayExpression,
    counted: &str,
    place: &str,
) -> Option<&'s HywayExpression> {
    let E::Call(call) = value else {
        return None;
    };
    let is_placed = call.phrase == PLACED_ITEM;
    match call.inputs.as_slice() {
        [list, at, ..] if is_placed => {
            let is_named = |e: &HywayExpression, name: &str| matches!(e, E::Name(n) if n == name);
            (is_named(list, counted) && is_named(at, place)).then_some(list)
        }
        _ => None,
    }
}

/// The item a block goes through beside the places of its own list, where its first sentence names
/// it: the places and the items are then gone through together. `None` for any other block, and
/// for a list of the state, which the block may change.
pub fn paired_item<'s>(
    scope: &Scope,
    place: &str,
    (list, sentences): (&HywayExpression, &'s [HywaySentence]),
) -> Option<PairedItem<'s>> {
    let counted = counted_name(list)?;
    let Kind::Let { name, value } = &sentences.first()?.kind else {
        return None;
    };
    let list = list_at(value, counted, place)?;
    let owner = reference(scope, counted)?.owner;
    matches!(owner, Owner::Local | Owner::Input).then_some(PairedItem { name, value, list })
}
