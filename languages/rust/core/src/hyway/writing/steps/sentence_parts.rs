use super::Placeholder;
use crate::hyway::type_names;

/// One part of a step's sentence, or of any line that introduces names.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SentencePart<'t> {
    /// Words as they are.
    Words(&'t str),
    /// The name between two underscores: `_name_`.
    Name(&'t str),
}

/// The name that starts at the underscore `text` starts with, and how long it is with both.
fn leading_name(text: &str) -> Option<(&str, usize)> {
    let inside = text.strip_prefix('_')?;
    let length = inside.find('_').filter(|length| *length > 0)?;
    Some((&inside[..length], length + 2))
}

/// The words of `text` and the names it introduces, in the order it has them.
pub fn sentence_parts(text: &str) -> Vec<SentencePart<'_>> {
    let mut parts = Vec::new();
    let mut words = 0;
    let mut place = 0;
    while let Some(next) = text[place..].find('_') {
        place += next;
        if let Some((name, length)) = leading_name(&text[place..]) {
            parts.push(SentencePart::Words(&text[words..place]));
            parts.push(SentencePart::Name(name));
            place += length;
            words = place;
        } else {
            place += 1;
        }
    }
    parts.push(SentencePart::Words(&text[words..]));
    parts
}

/// The names `text` introduces.
pub fn introduced_names(text: &str) -> Vec<&str> {
    sentence_parts(text)
        .into_iter()
        .filter_map(|part| match part {
            SentencePart::Name(name) => Some(name),
            SentencePart::Words(_) => None,
        })
        .collect()
}

/// `text` without the names it introduces.
pub fn without_names(text: &str) -> String {
    sentence_parts(text)
        .into_iter()
        .filter_map(|part| match part {
            SentencePart::Words(words) => Some(words),
            SentencePart::Name(_) => None,
        })
        .collect()
}

/// What a cucumber expression takes a value of the type as.
fn parameter(type_name: &str) -> &'static str {
    if type_name == type_names::NUMBER {
        "{float}"
    } else if type_names::is_number(type_name) {
        "{int}"
    } else {
        "{string}"
    }
}

/// The sentence as a cucumber expression: a whole number, a number or a text per placeholder.
pub fn cucumber_expression(sentence: &str, placeholders: &[Placeholder]) -> String {
    sentence_parts(sentence)
        .into_iter()
        .map(|part| match part {
            SentencePart::Words(words) => words,
            SentencePart::Name(name) => {
                let placeholder = placeholders.iter().find(|other| other.name == name);
                parameter(placeholder.map_or("", |placeholder| &placeholder.type_name))
            }
        })
        .collect()
}
