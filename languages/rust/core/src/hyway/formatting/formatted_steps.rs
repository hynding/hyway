use super::{formatted_sentences, formatted_type, Line};
use crate::hyway::parsing::{captures, Part};
use Part::{Is, Longest, LongestWithout, Shortest};

/// What says when a rule under a call holds: such a line gives no type.
const RULE_WORDS: [&str; 2] = [" when ", " unless "];
const FROM_TABLE: &str = " from the table";

/// The name and type of a step's placeholder, and how a scenario writes it.
fn placeholder(text: &str) -> Option<[&str; 2]> {
    let start = [Is("where _"), LongestWithout("_"), Is("_ is ")];
    let written = [Shortest, Is(" written \""), Longest, Is("\"")];
    let written = captures(&[&start[..], &written].concat(), text);
    let written = written.map(|[name, type_name, _]| [name, type_name]);
    written
        .or_else(|| captures(&[&start[..], &[Shortest, Is(FROM_TABLE)]].concat(), text))
        .or_else(|| captures(&[&start[..], &[Longest]].concat(), text))
}

fn typed(Line { text, inner }: Line) -> Line {
    let is_rule = RULE_WORDS.iter().any(|word| text.contains(word));
    let found = placeholder(&text).filter(|_| !is_rule);
    let written = found.map(|[name, type_name]| {
        let start = format!("where _{name}_ is ");
        let rest = &text[start.len() + type_name.len()..];
        format!("{start}{}{rest}", formatted_type(type_name))
    });
    Line {
        text: written.unwrap_or(text),
        inner: inner.into_iter().map(typed).collect(),
    }
}

/// Steps whose meaning is in the words `hyway format` writes; the Gherkin lines are kept.
pub fn formatted_steps(steps: Vec<Line>) -> Vec<Line> {
    let steps = steps.into_iter().map(|Line { text, inner }| Line {
        text,
        inner: formatted_sentences(inner).into_iter().map(typed).collect(),
    });
    steps.collect()
}
