use super::HywayMap;
use crate::hyway::HywayItem;

/// How a question starts unless its phrase does already: `can move`, `has changed`.
const IS: &str = "is";
const ASKED: [&str; 2] = ["can", "has"];

/// A question's name; the `is` a map starts it with gives way to a `can` or `has` of its own.
fn question_name(phrase: &str, name: impl Fn(&str) -> String) -> String {
    let asked = phrase
        .split_once(' ')
        .filter(|(word, rest)| ASKED.contains(word) && !rest.is_empty());
    asked
        .and_then(|(word, rest)| Some(format!("{word}{}", name(rest).strip_prefix(IS)?)))
        .unwrap_or_else(|| name(phrase))
}

/// The name the map gives the function a game's own item is written as, by the item's kind.
pub fn mapped_item_name(item: &HywayItem, map: &HywayMap) -> String {
    let naming = &map.naming;
    match item.kind.as_str() {
        "?" => question_name(&item.phrase, |phrase| naming.predicate.name(phrase)),
        "%" => naming.function.name(&item.phrase),
        "+" => naming.creation.name(&item.phrase),
        _ => naming.transition.name(&item.phrase),
    }
}
