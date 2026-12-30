use std::collections::BTreeMap;

use super::captures::{captures, Part};
use super::{parsed_refusal, parsed_sentences};
use crate::hyway::{HywayInput, HywaySentence};
use Part::{Every, Is, Longest, LongestWithout, OneOf};

const TYPE_MARK: char = '*';

/// What the block of an item's logic says.
pub struct ParsedLogic {
    pub inputs: Vec<HywayInput>,
    pub provides: Option<String>,
    pub provided_as: BTreeMap<String, String>,
    pub sentences: Vec<HywaySentence>,
}

/// The language and type of an `In language, written as type` line, which stands under
/// `Providing`.
fn written_as(line: &str) -> Option<[&str; 2]> {
    let word = Every(|c| c.is_ascii_alphanumeric() || c == '_');
    let text = line.trim_start();
    let pattern = [Is("In "), word, Is(", written as "), Longest];
    captures(&pattern, text).filter(|_| text.len() < line.len())
}

/// The input a `Where` line gives, whose type is its name's own unless said.
fn input(line: &str) -> Option<HywayInput> {
    let start = OneOf(&["Where _", "And _"]);
    let name = LongestWithout("_");
    let [_, name, type_name] =
        captures(&[start, name, Is("_ is "), Longest], line).or_else(|| {
            captures(&[start, name, Is("_")], line).map(|[start, name]| [start, name, name])
        })?;
    Some(HywayInput {
        name: name.to_owned(),
        type_name: type_name.replace(TYPE_MARK, ""),
    })
}

fn provided(line: &str) -> Option<String> {
    let [type_name] = captures(&[Is("Providing "), Longest], line)?;
    Some(type_name.replace(TYPE_MARK, ""))
}

/// Whether a line stands before an item's sentences: what it takes, provides or refuses.
fn is_opening(line: &str) -> bool {
    input(line).is_some() || provided(line).is_some() || parsed_refusal(line).is_some()
}

/// Reads an item's `Where`, `Providing`, `But refuses` and `Then` lines, and the `In language,
/// written as type` lines under `Providing`; an input with no type takes its name's. What the item
/// refuses comes before its other sentences.
pub fn parsed_logic(lines: &[&str]) -> ParsedLogic {
    let said: Vec<&str> = lines
        .iter()
        .copied()
        .filter(|line| written_as(line).is_none())
        .collect();
    let start = said.iter().position(|line| !is_opening(line));
    let (opening, rest) = said.split_at(start.unwrap_or(said.len()));
    let logic: Vec<&str> = rest
        .iter()
        .map(|line| line.strip_prefix("Then ").unwrap_or(line))
        .collect();
    let mut sentences: Vec<_> = opening.iter().filter_map(|l| parsed_refusal(l)).collect();
    sentences.extend(parsed_sentences(&logic));
    ParsedLogic {
        inputs: opening.iter().filter_map(|line| input(line)).collect(),
        provides: opening.iter().find_map(|line| provided(line)),
        provided_as: lines
            .iter()
            .filter_map(|line| written_as(line))
            .map(|[language, written]| (language.to_owned(), written.to_owned()))
            .collect(),
        sentences,
    }
}
