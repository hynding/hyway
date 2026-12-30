//! What the sentences of an item do to its state, and in which order.

use std::collections::BTreeSet;

use super::expressions::{inner_sentences, read_names};
use super::item_kinds::is_written_item;
use super::items::Items;
use crate::hyway::{HywayExpression, HywaySentence, HywaySentenceKind as Kind};

/// Every sentence of `sentences`, with those inside its blocks in place of the blocks.
pub fn all_sentences<'a>(
    sentences: impl IntoIterator<Item = &'a HywaySentence>,
) -> Vec<&'a HywaySentence> {
    sentences
        .into_iter()
        .flat_map(|sentence| match sentence.kind {
            Kind::Each { .. } | Kind::When(_) => all_sentences(inner_sentences(sentence)),
            _ => vec![sentence],
        })
        .collect()
}

/// Whether the sentence, which is no block, may change the state.
pub fn is_changing(sentence: &HywaySentence) -> bool {
    matches!(
        sentence.kind,
        Kind::Add { .. } | Kind::Set { .. } | Kind::Do { .. }
    )
}

/// Whether the sentence leaves the item wherever it is reached: a `give`, `stop` or `refuse`,
/// whatever its guard.
fn is_leaving_kind(sentence: &HywaySentence) -> bool {
    matches!(sentence.kind, Kind::Give(_) | Kind::Stop | Kind::Refuse(_))
}

/// Whether the sentences always leave their item: the last is a `give`, `stop` or `refuse` with no
/// guard.
pub fn is_leaving_block(sentences: &[HywaySentence]) -> bool {
    let last = sentences.last();
    last.is_some_and(|last| is_leaving_kind(last) && last.guard.is_none())
}

/// Whether the sentence is a `give`, `stop` or `refuse` when its guard is left out.
pub fn is_guarded_leaving(sentence: &HywaySentence) -> bool {
    is_leaving_kind(sentence)
}

/// The field an `add` or `set` changes and the value it does it with.
pub fn field_change(sentence: &HywaySentence) -> Option<(&str, &HywayExpression)> {
    match &sentence.kind {
        Kind::Add { value, field } | Kind::Set { value, field } => Some((field, value)),
        _ => None,
    }
}

/// Whether the name is an item with logic of its own, which may read any field of the state.
fn is_reading_state(items: &Items, name: &str) -> bool {
    items.get(name).is_some_and(is_written_item)
}

/// The field an unguarded `add` or `set` changes, when it gives the same whether the fields in
/// `changed` have been changed or not: it changes none of them again and reads none of them, by
/// name or through one of the game's items.
pub fn fresh_change<'s>(
    items: &Items,
    sentence: &'s HywaySentence,
    changed: &BTreeSet<&str>,
) -> Option<&'s str> {
    let (field, value) = field_change(sentence).filter(|_| sentence.guard.is_none())?;
    if changed.is_empty() {
        return Some(field);
    }
    let is_stale =
        |name: &str| changed.contains(name) || (name != field && is_reading_state(items, name));
    let is_fresh = !is_stale(field) && !read_names(value).into_iter().any(is_stale);
    is_fresh.then_some(field)
}

/// Sentences that are written together.
pub enum Run<'s> {
    /// Changes that do not depend on one another, so that a writer can make them all at once.
    Changes(Vec<&'s HywaySentence>),
    /// Any other sentence by itself, by its place.
    Single(usize),
}

/// The sentences in order, with each run of changes that do not depend on one another as one.
pub fn change_runs<'s>(items: &Items, sentences: &'s [HywaySentence]) -> Vec<Run<'s>> {
    let mut runs = Vec::new();
    let mut changed = BTreeSet::new();
    for (place, sentence) in sentences.iter().enumerate() {
        let fresh = fresh_change(items, sentence, &changed);
        match (runs.last_mut(), fresh) {
            (Some(Run::Changes(run)), Some(field)) if !changed.is_empty() => {
                run.push(sentence);
                changed.insert(field);
                continue;
            }
            _ => changed.clear(),
        }
        if let Some(field) = fresh_change(items, sentence, &changed) {
            changed.insert(field);
            runs.push(Run::Changes(vec![sentence]));
        } else {
            runs.push(Run::Single(place));
        }
    }
    runs
}

/// Whether a transition's sentences are guards that leave, then changes that do not depend on one
/// another, then at most a last `give`: all that can be written as one next state built at the
/// end, without a state that changes step by step.
pub fn is_direct(items: &Items, sentences: &[HywaySentence]) -> bool {
    let mut changed = BTreeSet::new();
    sentences.iter().enumerate().all(|(index, sentence)| {
        if matches!(sentence.kind, Kind::Give(_) | Kind::Stop) {
            let is_last = sentence.guard.is_none() && index == sentences.len() - 1;
            return changed.is_empty() || is_last;
        }
        fresh_change(items, sentence, &changed)
            .map(|field| changed.insert(field))
            .is_some()
    })
}

fn is_reporting(items: &Items, phrase: &str, seen: &mut Vec<String>) -> bool {
    let Some(item) = items.get(phrase) else {
        return false;
    };
    if seen.iter().any(|other| other == phrase) {
        return false;
    }
    seen.push(phrase.to_owned());
    let is_eventful =
        all_sentences(&item.sentences)
            .into_iter()
            .any(|sentence| match &sentence.kind {
                Kind::Emit { .. } => true,
                Kind::Do { phrase, .. } => is_reporting(items, phrase, seen),
                _ => false,
            });
    seen.pop();
    is_eventful
}

/// Whether the item called `phrase` reports events: it emits one, or does an item that does.
pub fn is_eventful(items: &Items, phrase: &str) -> bool {
    is_reporting(items, phrase, &mut Vec::new())
}
