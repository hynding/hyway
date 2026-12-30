//! What stands inside expressions and sentences.

use std::collections::BTreeSet;

use super::drawn_expressions::drawn_expressions;
use crate::hyway::{
    HywayExpression, HywayPair, HywaySentence, HywaySentenceKind as Kind, HywayTextPart,
};
use HywayExpression as E;

/// The value each pair gives its name.
pub fn pair_values(pairs: &[HywayPair]) -> impl Iterator<Item = &HywayExpression> {
    pairs.iter().map(|pair| &pair.value)
}

/// The expressions a text holds in its braces.
pub fn held_parts(parts: &[HywayTextPart]) -> Vec<&HywayExpression> {
    parts
        .iter()
        .filter_map(|part| match part {
            HywayTextPart::Held(held) => Some(held),
            HywayTextPart::Words(_) => None,
        })
        .collect()
}

/// The expressions that stand directly inside `expression`; none for a name, a number or an empty
/// list.
pub fn inner_expressions(expression: &HywayExpression) -> Vec<&HywayExpression> {
    match expression {
        E::Name(_) | E::Number(_) | E::None(_) => Vec::new(),
        E::Is { left, right }
        | E::Math { left, right, .. }
        | E::Pick { left, right, .. }
        | E::Compare { left, right, .. } => vec![left, right],
        E::Not(value) | E::Negate(value) | E::Nearest(value) | E::Places { value, .. } => {
            vec![value]
        }
        E::Or(terms) | E::And(terms) => terms.iter().collect(),
        E::Call(call) => {
            let rules = call.rules.iter().map(|rule| &*rule.value);
            call.inputs.iter().chain(rules).collect()
        }
        E::Choose {
            condition,
            chosen,
            otherwise,
        } => vec![condition, chosen, otherwise],
        E::Has { list, item } => vec![list, item],
        E::Without { list, .. } | E::Carried { list, .. } | E::Found { list, .. } => vec![list],
        E::Followed { first, rest } => vec![first, rest],
        E::Range { from, to } => vec![from, to],
        E::Each { list, value, .. } => vec![list, value],
        E::Those {
            list, condition, ..
        }
        | E::Search {
            list, condition, ..
        } => vec![list, condition],
        E::Make { pairs, .. } => pair_values(pairs).collect(),
        E::With { value, pairs } => std::iter::once(&**value)
            .chain(pair_values(pairs))
            .collect(),
        E::Text(parts) => held_parts(parts),
        E::Playing { pose, .. } => vec![pose],
    }
}

/// Every name an expression reads and every phrase it calls, once for each time it does.
pub fn read_names(expression: &HywayExpression) -> Vec<&str> {
    let own = match expression {
        E::Name(name) => Some(name),
        E::Call(call) => Some(&call.phrase),
        _ => None,
    };
    let inner = inner_expressions(expression);
    own.into_iter()
        .map(String::as_str)
        .chain(inner.into_iter().flat_map(read_names))
        .collect()
}

/// The sentences directly in a sentence's blocks.
pub fn inner_sentences(sentence: &HywaySentence) -> Vec<&HywaySentence> {
    match &sentence.kind {
        Kind::Each { sentences, .. } => sentences.iter().collect(),
        Kind::When(branches) => branches.iter().flat_map(|b| &b.sentences).collect(),
        _ => Vec::new(),
    }
}

/// The expressions a sentence says itself, without the sentences of a block: those at its head,
/// and its guard's condition.
pub fn own_expressions(sentence: &HywaySentence) -> Vec<&HywayExpression> {
    let mut held: Vec<_> = match &sentence.kind {
        Kind::Give(value)
        | Kind::Add { value, .. }
        | Kind::Set { value, .. }
        | Kind::Let { value, .. } => vec![value],
        Kind::Do { inputs, .. } => inputs.iter().collect(),
        Kind::Emit { pairs, .. } => pair_values(pairs).collect(),
        Kind::Refuse(message) => held_parts(message),
        Kind::When(branches) => branches
            .iter()
            .filter_map(|b| b.condition.as_ref())
            .collect(),
        Kind::Each { list, .. } => vec![list],
        Kind::Draw(drawing) => drawn_expressions(drawing),
        Kind::Stop | Kind::Unknown => Vec::new(),
    };
    held.extend(sentence.guard.as_ref().map(|guard| &guard.condition));
    held
}

/// Every expression that stands directly in one of the sentences, or in one inside its blocks.
pub fn held_expressions<'a>(
    sentences: impl IntoIterator<Item = &'a HywaySentence>,
) -> Vec<&'a HywayExpression> {
    let mut held = Vec::new();
    for sentence in sentences {
        held.extend(own_expressions(sentence));
        held.extend(held_expressions(inner_sentences(sentence)));
    }
    held
}

/// Every name the sentences read, in their blocks and guards too.
pub fn names_read_in<'a>(sentences: impl IntoIterator<Item = &'a HywaySentence>) -> Vec<&'a str> {
    let held = held_expressions(sentences).into_iter();
    held.flat_map(read_names).collect()
}

fn names_in_expression(expression: &HywayExpression) -> Vec<&str> {
    let mut names: Vec<&str> = match expression {
        E::Each { name, .. } | E::Those { name, .. } | E::Search { name, .. } => vec![name],
        E::Call(call) => {
            let items = call.rules.iter().flat_map(|rule| &rule.items);
            items.map(String::as_str).collect()
        }
        _ => Vec::new(),
    };
    let inner = inner_expressions(expression);
    names.extend(inner.into_iter().flat_map(names_in_expression));
    names
}

fn names_in_sentence(sentence: &HywaySentence) -> Vec<&str> {
    let mut names: Vec<&str> = match &sentence.kind {
        Kind::Let { name, .. } | Kind::Each { name, .. } => vec![name],
        _ => Vec::new(),
    };
    let inner = inner_sentences(sentence);
    names.extend(inner.into_iter().flat_map(names_in_sentence));
    names
}

/// The names the sentences give things: by a `let`, an `each`, a `those`, an `any` or a rule.
pub fn introduced_names(sentences: &[HywaySentence]) -> BTreeSet<&str> {
    let held = held_expressions(sentences);
    sentences
        .iter()
        .flat_map(names_in_sentence)
        .chain(held.into_iter().flat_map(names_in_expression))
        .collect()
}
