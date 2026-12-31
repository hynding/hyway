use super::captures::{plain_captures, Part};
use super::number_expression::is_number;
use super::number_type;
use crate::hyway::HywayItem;
use Part::{Is, Longest, OneOf};

const CONSTANT: &str = "=";

/// Reads a heading that says what a constant stands for: `phrase = number`, or
/// `phrase = list of type` with the rows of a table under it.
fn constant(text: &str) -> Option<HywayItem> {
    let [phrase, said] = plain_captures(&[Longest, Is(" = "), Longest], text)?;
    let (value, provides) = if is_number(said) {
        (Some(said.to_owned()), number_type(said).to_owned())
    } else if said.starts_with("list of ") {
        (None, said.replace('*', ""))
    } else {
        return None;
    };
    Some(HywayItem {
        phrase: phrase.to_owned(),
        kind: CONSTANT.to_owned(),
        value,
        provides: Some(provides),
        ..HywayItem::default()
    })
}

/// Reads `phrase (kind)`, with `~` before the kind's symbol for a private item.
fn kind_heading(text: &str) -> Option<HywayItem> {
    let start = OneOf(&[" (~", " ("]);
    let [phrase, start, kind] = plain_captures(&[Longest, start, Longest, Is(")")], text)?;
    let is_symbol = kind.chars().count() == 1 && kind.trim() == kind;
    is_symbol.then(|| HywayItem {
        phrase: phrase.to_owned(),
        kind: kind.to_owned(),
        is_private: start.ends_with('~'),
        ..HywayItem::default()
    })
}

/// Reads a heading as the start of an item; `None` when it names a section instead.
pub fn parsed_heading(text: &str) -> Option<HywayItem> {
    constant(text).or_else(|| kind_heading(text))
}
