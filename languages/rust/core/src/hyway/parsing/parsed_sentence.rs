use super::captures::{captures, Part};
use super::guard::{guard, GUARD_WORDS};
use super::{masked, parsed_drawing, parsed_expression, parsed_pairs, parsed_refusal, parts};
use crate::hyway::{HywayExpression, HywaySentence, HywaySentenceKind};
use Part::{Is, Longest, LongestWithout, Shortest};

type Kind = HywaySentenceKind;

/// A value that is one of two (`a when c, otherwise b`): its `when` is not a guard.
const OTHERWISE: &str = ", otherwise ";

/// The field a sentence changes: a name, read as one.
fn field_name(text: &str) -> String {
    match parsed_expression(text) {
        HywayExpression::Name(name) => name,
        _ => String::new(),
    }
}

/// Reads `give`, `add` and `set`.
fn change(text: &str) -> Option<Kind> {
    if let Some([value]) = captures(&[Is("give "), Longest], text) {
        return Some(Kind::Give(parsed_expression(value)));
    }
    if let Some([value, list]) = captures(&[Is("add "), Longest, Is(" to "), Longest], text) {
        return Some(Kind::Add {
            value: parsed_expression(value),
            field: field_name(list),
        });
    }
    // The field is the words up to the first ` to `: a value may hold `up to`.
    let [field, value] = captures(&[Is("set "), Shortest, Is(" to "), Longest], text)?;
    Some(Kind::Set {
        value: parsed_expression(value),
        field: field_name(field),
    })
}

fn named_value(text: &str) -> Option<Kind> {
    let pattern = [Is("let _"), LongestWithout("_"), Is("_ be "), Longest];
    let [name, value] = captures(&pattern, text)?;
    Some(Kind::Let {
        name: name.to_owned(),
        value: parsed_expression(value),
    })
}

/// What stands after `start`, and what follows the first `with` in it; "" when it has none.
fn with_sides<'t>(start: &str, text: &'t str) -> Option<[&'t str; 2]> {
    captures(&[Is(start), Shortest, Is(" with "), Longest], text)
        .or_else(|| captures(&[Is(start), Longest], text).map(|[whole]| [whole, ""]))
}

/// The values of a list written with commas; none when the text is empty.
fn values(text: &str) -> Vec<HywayExpression> {
    if text.is_empty() {
        return Vec::new();
    }
    parts(text, ", ")
        .into_iter()
        .map(parsed_expression)
        .collect()
}

/// Reads `stop`, `let`, `do` and `emit`.
fn action(text: &str) -> Option<Kind> {
    if text == "stop" {
        return Some(Kind::Stop);
    }
    if let Some(named) = named_value(text) {
        return Some(named);
    }
    if let Some([phrase, inputs]) = with_sides("do ", text) {
        return Some(Kind::Do {
            phrase: phrase.to_owned(),
            inputs: values(inputs),
        });
    }
    let [event, pairs] = with_sides("emit ", text)?;
    Some(Kind::Emit {
        event: event.to_owned(),
        pairs: parsed_pairs(pairs),
    })
}

/// The sentence before a trailing `when` or `unless`, that word and its condition. A condition
/// holds no text, so a `when` before a closing quote is a word of the text.
fn guarded_parts(line: &str) -> Option<[&str; 3]> {
    if masked(line).contains(OTHERWISE) {
        return None;
    }
    captures(&[Longest, GUARD_WORDS, LongestWithout("\"")], line)
}

/// Reads one sentence of logic, with its trailing `when` or `unless` if it has one. A sentence
/// this reader does not know yet is read as `Unknown`.
pub fn parsed_sentence(line: &str) -> HywaySentence {
    if let Some(refusal) = parsed_refusal(line) {
        return refusal;
    }
    let guarded = guarded_parts(line);
    let text = guarded.map_or(line, |[text, _, _]| text);
    HywaySentence {
        text: line.to_owned(),
        guard: guarded.map(|[_, words, condition]| guard(words, condition)),
        kind: change(text)
            .or_else(|| action(text))
            .or_else(|| parsed_drawing(text).map(|drawing| Kind::Draw(Box::new(drawing))))
            .unwrap_or(Kind::Unknown),
    }
}
