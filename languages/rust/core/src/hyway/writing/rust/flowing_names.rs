use std::collections::BTreeSet;

use super::is_taking_iterator;
use crate::hyway::writing::drawing::is_drawing;
use crate::hyway::writing::expressions::names_read_in;
use crate::hyway::writing::scope::Scope;
use crate::hyway::{HywayExpression, HywaySentence, HywaySentenceKind as Kind};
use HywayExpression as E;

/// Whether the value goes through the list called `name` once, one item after another.
fn is_going_through(scope: &Scope, value: &HywayExpression, name: &str) -> bool {
    let is_named = |input: &HywayExpression| matches!(input, E::Name(other) if other == name);
    match value {
        E::Each { list, .. } | E::Those { list, .. } | E::Search { list, .. } => is_named(list),
        E::Followed { first, rest } => is_named(first) || is_named(rest),
        E::Call(call) => {
            let place = call.inputs.iter().position(is_named);
            let item = scope.game.items.get(&call.phrase);
            item.zip(place)
                .is_some_and(|(item, place)| is_taking_iterator(item, place))
        }
        _ => false,
    }
}

/// The list a `let` makes item by item, which Rust makes only as its items are asked for, and how
/// it is made.
fn made_list(sentence: &HywaySentence) -> Option<(&str, &HywayExpression)> {
    match &sentence.kind {
        Kind::Let {
            name,
            value: value @ (E::Each { .. } | E::Those { .. }),
        } => Some((name, value)),
        _ => None,
    }
}

/// The one value a sentence works out.
fn sentence_value(sentence: &HywaySentence) -> Option<&HywayExpression> {
    match &sentence.kind {
        Kind::Give(value)
        | Kind::Add { value, .. }
        | Kind::Set { value, .. }
        | Kind::Let { value, .. } => Some(value),
        _ => None,
    }
}

/// Whether the first of the `later` sentences that does more than make a list goes through this
/// one.
fn is_handed_on(scope: &Scope, later: &[HywaySentence], name: &str) -> bool {
    let is_reading =
        |sentence: &HywaySentence| names_read_in(std::slice::from_ref(sentence)).contains(&name);
    let Some(place) = later.iter().position(is_reading) else {
        return false;
    };
    let is_going = |value| is_going_through(scope, value, name);
    later[..place]
        .iter()
        .all(|other| made_list(other).is_some())
        && sentence_value(&later[place]).is_some_and(is_going)
}

fn handed_names<'s>(scope: &Scope, sentences: &'s [HywaySentence]) -> Vec<&'s str> {
    let mut names = Vec::new();
    for (index, sentence) in sentences.iter().enumerate() {
        if let Some((name, value)) = made_list(sentence) {
            if !is_drawing(scope, value) && is_handed_on(scope, &sentences[index + 1..], name) {
                names.push(name);
            }
        }
        match &sentence.kind {
            Kind::Each { sentences, .. } => names.extend(handed_names(scope, sentences)),
            Kind::When(branches) => names.extend(
                branches
                    .iter()
                    .flat_map(|branch| handed_names(scope, &branch.sentences)),
            ),
            _ => {}
        }
    }
    names
}

/// The names of the lists Rust need not collect: each is made item by item by a `let`, gone
/// through once by a later sentence with nothing but such lists between, and read nowhere else.
pub fn flowing_names<'g>(scope: &Scope<'g>) -> BTreeSet<&'g str> {
    let sentences = &scope.item.sentences;
    let read = names_read_in(sentences);
    let mut names = handed_names(scope, sentences);
    names.retain(|name| read.iter().filter(|other| *other == name).count() == 1);
    names.into_iter().collect()
}
