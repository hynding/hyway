use std::collections::BTreeSet;

use super::expressions::{held_expressions, inner_expressions, introduced_names};
use super::item_kinds::{is_stateful, is_written_item};
use super::Game;
use crate::hyway::{HywayExpression, HywayItem};

/// Every name an expression reads and every item it calls; a part of a value is neither.
fn names<'e>(game: &Game, expression: &'e HywayExpression) -> Vec<&'e str> {
    let own = match expression {
        HywayExpression::Name(name) => Some(name),
        HywayExpression::Call(call) if game.items.get(&call.phrase).is_some() => Some(&call.phrase),
        _ => None,
    };
    let inner = inner_expressions(expression);
    own.into_iter()
        .map(String::as_str)
        .chain(inner.into_iter().flat_map(|inner| names(game, inner)))
        .collect()
}

/// Whether the name is a field of the state or the options.
fn is_field(game: &Game, name: &str) -> bool {
    let mut fields = game.state.fields.iter().chain(&game.options.fields);
    fields.any(|field| field.name == name)
}

fn is_reading(game: &Game, item: &HywayItem, seen: &BTreeSet<&str>) -> bool {
    if !item.native.is_empty() || is_stateful(item) {
        return true;
    }
    let mut own = introduced_names(&item.sentences);
    own.extend(item.inputs.iter().map(|input| input.name.as_str()));
    let mut inside = seen.clone();
    inside.insert(&item.phrase);
    held_expressions(&item.sentences)
        .into_iter()
        .flat_map(|expression| names(game, expression))
        .filter(|name| !own.contains(name))
        .any(|name| match game.items.get(name) {
            Some(called) if is_written_item(called) => {
                !inside.contains(name) && is_reading(game, called, &inside)
            }
            _ => is_field(game, name),
        })
}

/// Whether a function or predicate reads nothing of the game's state, itself or through another
/// item, so that it is written without the state: all it needs are its inputs.
pub fn is_stateless(game: &Game, item: &HywayItem) -> bool {
    is_written_item(item) && !is_reading(game, item, &BTreeSet::new())
}
