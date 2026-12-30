use crate::hyway::page::HywayAction;
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::parsed_expression;

/// Reads what a player has the engine do: a phrase, or one with its values (`sort with left`).
pub fn parsed_action(text: &str) -> HywayAction {
    let pattern = [Part::Shortest, Part::Is(" with "), Part::Longest];
    let Some([phrase, inputs]) = captures(&pattern, text) else {
        return HywayAction {
            phrase: text.to_owned(),
            inputs: Vec::new(),
        };
    };
    HywayAction {
        phrase: phrase.to_owned(),
        inputs: inputs.split(", ").map(parsed_expression).collect(),
    }
}
