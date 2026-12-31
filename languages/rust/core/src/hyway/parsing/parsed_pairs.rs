use super::captures::{captures, Part};
use super::{parsed_expression, parts};
use crate::hyway::HywayPair;

const PAIR: [Part; 3] = [Part::Shortest, Part::Is(" -> "), Part::Longest];

/// Reads `name -> value, name -> value`; a bare name is its own value. None for an empty text.
pub fn parsed_pairs(text: &str) -> Vec<HywayPair> {
    if text.is_empty() {
        return Vec::new();
    }
    parts(text, ", ")
        .into_iter()
        .map(|pair| {
            let [name, value] = captures(&PAIR, pair).unwrap_or([pair, pair]);
            HywayPair {
                name: name.to_owned(),
                value: parsed_expression(value),
            }
        })
        .collect()
}
