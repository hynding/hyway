use std::collections::BTreeMap;

use super::item_kinds::is_creation;
use super::scope::Scope;
use super::{refusal, Written};
use crate::hyway::{HywaySentence, HywaySentenceKind as Kind};

/// How the state of a transition that starts a new one comes to be.
#[derive(Debug)]
pub enum Start<'g> {
    /// Another creation gives it: the `do` sentence that says which.
    Done(&'g HywaySentence),
    /// It is built, with the sentence that sets each field, by field.
    Built(BTreeMap<&'g str, &'g HywaySentence>),
}

/// How a transition that starts a new state is laid out for a writer.
#[derive(Debug)]
pub struct Creation<'g> {
    /// The sentences before there is a state: names it works out and what it refuses.
    pub opening: Vec<&'g HywaySentence>,
    pub start: Start<'g>,
    /// The sentences that follow once the state exists.
    pub rest: &'g [HywaySentence],
}

/// Whether the sentence may come before there is a state, and needs none.
fn is_stateless(sentence: &HywaySentence) -> bool {
    matches!(sentence.kind, Kind::Let { .. } | Kind::Refuse(_))
}

/// The state another creation gives, when that is how the scope's item starts.
fn started<'g>(scope: &Scope<'g>) -> Option<Creation<'g>> {
    let sentences = &scope.item.sentences;
    let place = sentences.iter().position(|s| !is_stateless(s))?;
    let start = &sentences[place];
    let Kind::Do { phrase, .. } = &start.kind else {
        return None;
    };
    let is_starting = scope.game.items.get(phrase).is_some_and(is_creation);
    (is_starting && start.guard.is_none()).then(|| Creation {
        opening: sentences[..place].iter().collect(),
        start: Start::Done(start),
        rest: &sentences[place + 1..],
    })
}

/// The sentences before the state exists, up to the one that sets the last field left.
fn built<'g>(scope: &Scope<'g>) -> Written<Creation<'g>> {
    let item = scope.item;
    let is_given = |name: &str| item.inputs.iter().any(|input| input.name == name);
    let fields = scope.game.state.fields.iter().map(|f| f.name.as_str());
    let mut missing: Vec<&str> = fields.filter(|name| !is_given(name)).collect();
    let mut sets = BTreeMap::new();
    let mut opening = Vec::new();
    let mut taken = 0;
    for sentence in &item.sentences {
        if missing.is_empty() {
            break;
        }
        match &sentence.kind {
            Kind::Set { field, .. } if sentence.guard.is_none() => {
                sets.insert(field.as_str(), sentence);
                missing.retain(|name| name != field);
            }
            _ if is_stateless(sentence) => opening.push(sentence),
            _ => break,
        }
        taken += 1;
    }
    if let Some(unset) = missing.first() {
        return Err(refusal(format!(
            "hyway cannot write \"{}\": it does not set \"{unset}\" before the state is used",
            item.phrase
        )));
    }
    Ok(Creation {
        opening,
        start: Start::Built(sets),
        rest: &item.sentences[taken..],
    })
}

/// How the scope's item starts a new state, or `None` when its kind is not one that does. It
/// starts with what another creation gives (`do start level with level`), or it has no state until
/// every field is set, or given by an input of the same name (`new game` takes the `options`).
/// Fails when a field is not set before the first sentence that is neither a `set`, a `let` nor a
/// `refuse`.
pub fn creation<'g>(scope: &Scope<'g>) -> Written<Option<Creation<'g>>> {
    if !is_creation(scope.item) {
        return Ok(None);
    }
    match started(scope) {
        Some(creation) => Ok(Some(creation)),
        None => built(scope).map(Some),
    }
}
