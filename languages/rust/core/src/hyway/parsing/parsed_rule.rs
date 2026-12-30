use super::captures::{captures, Part};
use super::guard::{guard_word, GUARD_WORDS};
use super::parsed_expression::boxed;
use crate::hyway::HywayRule;
use Part::{Is, Longest, Shortest, ShortestWithout};

/// The names `text` starts with (`_node_, _step_`) and what follows them.
fn leading_names(text: &str) -> Option<(Vec<String>, &str)> {
    let mut names = Vec::new();
    let mut rest = text;
    loop {
        let (name, after) = rest.strip_prefix('_')?.split_once('_')?;
        if name.is_empty() {
            return None;
        }
        names.push(name.to_owned());
        match after.strip_prefix(", _") {
            Some(_) => rest = &after[2..],
            None => return Some((names, after)),
        }
    }
}

/// `_point_ is open when condition`, or `_first_, _second_ are joined when condition`: a rule that
/// answers yes or no.
fn answering(text: &str) -> Option<HywayRule> {
    let (items, rest) = leading_names(text)?;
    let said = rest
        .strip_prefix(" is ")
        .or_else(|| rest.strip_prefix(" are "))?;
    let [name, words, condition] = captures(&[Shortest, GUARD_WORDS, Longest], said)?;
    Some(HywayRule {
        name: name.to_owned(),
        items,
        word: Some(guard_word(words)),
        value: boxed(condition),
    })
}

/// `next node of _node_, _step_ is value`: a rule that gives a value.
fn giving(text: &str) -> Option<HywayRule> {
    let (name, items, value) = text.match_indices(" of ").find_map(|(at, of)| {
        let (items, rest) = leading_names(&text[at + of.len()..])?;
        Some((&text[..at], items, rest.strip_prefix(" is ")?))
    })?;
    Some(HywayRule {
        name: name.to_owned(),
        items,
        word: None,
        value: boxed(value),
    })
}

/// `attempt is value`: a rule that is asked about nothing.
fn plain(text: &str) -> Option<HywayRule> {
    let [name, value] = captures(&[ShortestWithout("_"), Is(" is "), Longest], text)?;
    Some(HywayRule {
        name: name.to_owned(),
        items: Vec::new(),
        word: None,
        value: boxed(value),
    })
}

/// Reads a line under a call as the rule it hands to the call; `None` when it is not one.
pub fn parsed_rule(line: &str) -> Option<HywayRule> {
    let text = line.strip_prefix("where ")?;
    answering(text)
        .or_else(|| giving(text))
        .or_else(|| plain(text))
}
