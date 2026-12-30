use super::{Line, EARLIER_QUESTION, QUESTION};
use crate::hyway::replaced_word;

const MAX_WIDTH: usize = 80;
/// The keys that tell a field with more to say from something else with lines under it.
const FIELD_KEYS: [&str; 2] = ["type", "about"];
const TYPE_KEY: &str = "type";
/// What a value cannot hold bare in braces.
const UNBRACED: &str = ",{}[]#";
/// What starts a value of more than one line, or one that names another.
const UNBRACED_START: &str = "|>&*!";

/// A key of a field and what it says.
struct Entry {
    key: String,
    value: String,
}

fn renamed(type_name: &str) -> String {
    replaced_word(type_name, EARLIER_QUESTION, QUESTION)
}

/// The key and value of a line; `None` when it is not a pair of them.
fn key_and_value(text: &str) -> Option<(&str, &str)> {
    let (key, value) = text.split_once(':')?;
    let is_key = !key.is_empty() && !key.contains(['"', '{', '}']);
    let value = value.strip_prefix(' ')?.trim_start_matches(' ');
    (is_key && !value.is_empty()).then_some((key, value))
}

fn entry(text: &str) -> Option<Entry> {
    let (key, value) = key_and_value(text)?;
    let value = if key == TYPE_KEY {
        renamed(value)
    } else {
        value.to_owned()
    };
    let key = key.to_owned();
    Some(Entry { key, value })
}

/// The entries of what stands in braces, which commas outside quotes part.
fn braced_parts(text: &str) -> Vec<&str> {
    let mut quotes_after = text.matches('"').count();
    let mut parts = Vec::new();
    let mut start = 0;
    for (place, character) in text.char_indices() {
        if character == '"' {
            quotes_after -= 1;
        } else if character == ',' && quotes_after.is_multiple_of(2) {
            parts.push(text[start..place].trim_start_matches(' '));
            start = place + 1;
        }
    }
    parts.push(text[start..].trim_start_matches(' '));
    parts
}

/// A field's name and the lines that may be its keys, in braces or indented; `None` when it has none.
fn name_and_lines(field: &Line) -> Option<(&str, Vec<&str>)> {
    let Line { text, inner } = field;
    let braced = key_and_value(text).and_then(|(name, value)| {
        let braced = value.strip_prefix('{')?.strip_suffix('}')?;
        Some((name, braced.trim_matches(' ')))
    });
    if let Some((name, braced)) = braced {
        return inner.is_empty().then(|| (name, braced_parts(braced)));
    }
    let name = text.strip_suffix(':')?;
    let is_flat = inner.iter().all(|line| line.inner.is_empty());
    is_flat.then(|| (name, inner.iter().map(|line| line.text.as_str()).collect()))
}

/// A field's name and keys; `None` when it has none, or holds something that is no key.
fn name_and_entries(field: &Line) -> Option<(&str, Vec<Entry>)> {
    let (name, lines) = name_and_lines(field)?;
    let entries: Option<Vec<Entry>> = lines.into_iter().map(entry).collect();
    let entries = entries?;
    let is_field = entries
        .iter()
        .any(|entry| FIELD_KEYS.contains(&entry.key.as_str()));
    is_field.then_some((name, entries))
}

/// Whether a value may stand in braces.
fn is_braced(value: &str) -> bool {
    let quoted = value.strip_prefix('"').and_then(|v| v.strip_suffix('"'));
    match quoted.filter(|quoted| !quoted.contains('"')) {
        Some(quoted) => !quoted.contains(','),
        None => !value.contains(|c| UNBRACED.contains(c)) && !value.starts_with(starts_unbraced),
    }
}

fn starts_unbraced(character: char) -> bool {
    UNBRACED_START.contains(character)
}

/// A field with its keys on one line in braces when that fits in 80 columns, its `indent` included,
/// and no value holds a comma, and on a line each otherwise. A field of a type alone is its name when
/// the two are the same.
pub fn formatted_field(field: Line, indent: usize) -> Line {
    if let Some((name, entries)) = name_and_entries(&field) {
        let lines = entries.iter();
        let lines = lines.map(|Entry { key, value }| format!("{key}: {value}"));
        let lines: Vec<String> = lines.collect();
        let text = format!("{name}: {{ {} }}", lines.join(", "));
        // Counted the way JavaScript counts, so that both toolchains break the same lines.
        let is_fitting = indent + text.encode_utf16().count() <= MAX_WIDTH;
        if is_fitting && entries.iter().all(|entry| is_braced(&entry.value)) {
            return Line::alone(text);
        }
        return Line {
            text: format!("{name}:"),
            inner: lines.into_iter().map(Line::alone).collect(),
        };
    }
    let entry = key_and_value(&field.text).filter(|_| field.inner.is_empty());
    let Some((key, value)) = entry else {
        return field;
    };
    let type_name = renamed(value);
    Line::alone(if key == type_name {
        type_name
    } else {
        format!("{key}: {type_name}")
    })
}
