use super::captures::{captures, Part};
use super::parsed_expression::boxed;
use super::sides;
use crate::hyway::{HywayExpression, HywayListEnd, HywayQuantity};
use Part::{Before, Is, Longest, LongestWithout, OneOf, Shortest, ShortestWithout};

const IN: Part = Is("_ in ");
const NAME: Part = LongestWithout("_");
const FIRST: &str = "first";

/// Reads `those _name_ in list where condition`.
fn those(text: &str) -> Option<HywayExpression> {
    let pattern = [Is("those _"), NAME, IN, Shortest, Is(" where "), Longest];
    let [name, list, condition] = captures(&pattern, text)?;
    Some(HywayExpression::Those {
        name: name.to_owned(),
        list: boxed(list),
        condition: boxed(condition),
    })
}

/// Reads `any _name_ in list where condition`, or `every`.
fn search(text: &str) -> Option<HywayExpression> {
    let starts = OneOf(&["any _", "every _"]);
    let pattern = [starts, NAME, IN, Shortest, Is(" where "), Longest];
    let [start, name, list, condition] = captures(&pattern, text)?;
    let quantity = if start.starts_with("any") {
        HywayQuantity::Any
    } else {
        HywayQuantity::Every
    };
    Some(HywayExpression::Search {
        quantity,
        name: name.to_owned(),
        list: boxed(list),
        condition: boxed(condition),
    })
}

/// Reads `each _name_ in list as value`.
fn each(text: &str) -> Option<HywayExpression> {
    let pattern = [Is("each _"), NAME, IN, Shortest, Is(" as "), Longest];
    let [name, list, value] = captures(&pattern, text)?;
    Some(HywayExpression::Each {
        name: name.to_owned(),
        list: boxed(list),
        value: boxed(value),
    })
}

/// Reads the forms that name each item of a list: `those`, `any`, `every` and `each`.
pub fn named_item_form(text: &str) -> Option<HywayExpression> {
    those(text).or_else(|| search(text)).or_else(|| each(text))
}

/// Reads `field of each event in list`.
pub fn carried_form(text: &str) -> Option<HywayExpression> {
    let event = ShortestWithout("_");
    let pattern = [
        Before(&[" of "]),
        Is(" of each "),
        event,
        Is(" in "),
        Longest,
    ];
    let [field, event, list] = captures(&pattern, text)?;
    Some(HywayExpression::Carried {
        field: field.to_owned(),
        event: event.to_owned(),
        list: boxed(list),
    })
}

/// Reads `first event in list`.
pub fn first_event_form(text: &str) -> Option<HywayExpression> {
    let pattern = [Is("first "), ShortestWithout("_,"), Is(" in "), Longest];
    let [event, list] = captures(&pattern, text)?;
    // `first of list` is a call.
    (!event.starts_with("of ")).then(|| HywayExpression::Found {
        event: event.to_owned(),
        list: boxed(list),
    })
}

/// Reads the list forms `followed by` and `without its`.
pub fn list_part_form(text: &str) -> Option<HywayExpression> {
    if let Some((first, rest)) = sides(text, " followed by ") {
        return Some(HywayExpression::Followed {
            first: boxed(first),
            rest: boxed(rest),
        });
    }
    let pattern = [Longest, Is(" without its "), OneOf(&[FIRST, "last"])];
    let [list, end] = captures(&pattern, text)?;
    let end = if end == FIRST {
        HywayListEnd::First
    } else {
        HywayListEnd::Last
    };
    Some(HywayExpression::Without {
        list: boxed(list),
        end,
    })
}
