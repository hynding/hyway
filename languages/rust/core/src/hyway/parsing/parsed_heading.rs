use super::captures::{plain_captures, Part};
use super::number_expression::is_number;
use super::{number_type, parsed_expression};
use crate::hyway::{HywayExpression, HywayItem};
use Part::{Is, Longest, OneOf};

const CONSTANT: &str = "=";

/// The shape that `a type with pairs` makes, and its type.
fn made_shape(said: &str) -> Option<(HywayExpression, String)> {
    if !said.starts_with("a ") && !said.starts_with("an ") {
        return None;
    }
    let made = parsed_expression(said);
    let HywayExpression::Make { type_name, .. } = &made else {
        return None;
    };
    let type_name = type_name.clone();
    Some((made, type_name))
}

/// Reads a heading that says what a constant stands for: `phrase = number`, `phrase = list of type`
/// with the rows of a table under it, or `phrase = a type with pairs`.
fn constant(text: &str) -> Option<HywayItem> {
    let [phrase, said] = plain_captures(&[Longest, Is(" = "), Longest], text)?;
    let mut item = HywayItem {
        phrase: phrase.to_owned(),
        kind: CONSTANT.to_owned(),
        ..HywayItem::default()
    };
    item.provides = Some(if is_number(said) {
        item.value = Some(said.to_owned());
        number_type(said).to_owned()
    } else if said.starts_with("list of ") {
        said.replace('*', "")
    } else {
        let (made, type_name) = made_shape(said)?;
        item.made = Some(made);
        type_name
    });
    Some(item)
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
