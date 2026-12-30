use std::collections::BTreeMap;

use super::expressions::{held_expressions, inner_expressions, own_expressions, read_names};
use super::item_kinds::is_creation;
use super::sentences::{is_changing, is_leaving_block};
use crate::hyway::{
    HywayExpression, HywayItem, HywayListEnd, HywaySentence, HywaySentenceKind as Kind,
};
use HywayExpression as E;

/// The name of the list the value is all of, or all but the last item of.
fn whole(value: &HywayExpression) -> Option<&str> {
    match value {
        E::Name(name) => Some(name),
        E::Without {
            list,
            end: HywayListEnd::Last,
        } => whole(list),
        E::Choose {
            chosen, otherwise, ..
        } => whole(chosen).filter(|name| whole(otherwise) == Some(name)),
        _ => None,
    }
}

/// Whether the state is as it was after the sentence, wherever the item goes on from it.
fn is_still(sentence: &HywaySentence) -> bool {
    match &sentence.kind {
        Kind::Each { sentences, .. } => sentences.iter().all(is_still),
        Kind::When(branches) => branches
            .iter()
            .map(|branch| &branch.sentences)
            .all(|sentences| is_leaving_block(sentences) || sentences.iter().all(is_still)),
        _ => !is_changing(sentence),
    }
}

/// How often the list called `name` is searched in the expression.
fn search_count(expression: &HywayExpression, name: &str) -> usize {
    let is_search = matches!(
        expression,
        E::Has { list, .. } if matches!(&**list, E::Name(searched) if searched == name)
    );
    let inner = inner_expressions(expression).into_iter();
    usize::from(is_search) + inner.map(|part| search_count(part, name)).sum::<usize>()
}

/// Whether the sentence is `set field to first followed by name`, where `first` is a name.
fn is_put_back(sentence: &HywaySentence, field: &str, name: &str) -> bool {
    let Kind::Set {
        field: changed,
        value: E::Followed { first, rest },
    } = &sentence.kind
    else {
        return false;
    };
    let is_named = matches!((&**first, &**rest), (E::Name(_), E::Name(rest)) if rest == name);
    is_named && sentence.guard.is_none() && changed == field
}

/// Whether the name the sentence at `start` gives the start of `field` is only searched until the
/// field's list is made of it again, with nothing changed between.
fn is_kept(sentences: &[HywaySentence], start: usize, (name, field): (&str, &str)) -> bool {
    let end = sentences.iter().position(|s| is_put_back(s, field, name));
    let Some(between) = end.and_then(|end| sentences.get(start + 1..end)) else {
        return false;
    };
    let heads = between.iter().flat_map(own_expressions);
    let searches: usize = heads.map(|held| search_count(held, name)).sum();
    let held = held_expressions(sentences);
    let reads = held.into_iter().flat_map(read_names);
    between.iter().all(is_still) && reads.filter(|read| *read == name).count() == searches + 1
}

/// The names a list need not be copied for, each with the field of the state it is the start of: a
/// `let` names all of the field, or all but its last item, and the name is only searched before
/// the field is set to an item followed by it. The length of the start says it all. `is_listed`
/// says which fields the language keeps in a list it can use this way.
pub fn kept_parts(item: &HywayItem, is_listed: impl Fn(&str) -> bool) -> BTreeMap<String, String> {
    let mut parts = BTreeMap::new();
    if is_creation(item) {
        return parts;
    }
    for (start, sentence) in item.sentences.iter().enumerate() {
        let Kind::Let { name, value } = &sentence.kind else {
            continue;
        };
        let field = whole(value).filter(|field| is_listed(field));
        let is_kept = |field: &&str| is_kept(&item.sentences, start, (name, field));
        if let Some(field) = field.filter(is_kept) {
            parts.insert(name.clone(), field.to_owned());
        }
    }
    parts
}
