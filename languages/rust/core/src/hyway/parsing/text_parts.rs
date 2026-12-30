use super::parsed_expression;
use crate::hyway::HywayTextPart;

/// The words before the first braces that hold something, what they hold, and the rest.
fn first_held(text: &str) -> Option<(&str, &str, &str)> {
    text.match_indices('{').find_map(|(start, _)| {
        let (held, rest) = text[start + 1..].split_once('}')?;
        (!held.is_empty()).then_some((&text[..start], held, rest))
    })
}

fn words(text: &str) -> Option<HywayTextPart> {
    (!text.is_empty()).then(|| HywayTextPart::Words(text.to_owned()))
}

/// The words of a text and the expressions that stand in braces between them, in order
/// (`at most {max gems}`). None for an empty text.
pub fn text_parts(text: &str) -> Vec<HywayTextPart> {
    let mut parts = Vec::new();
    let mut rest = text;
    while let Some((before, held, after)) = first_held(rest) {
        parts.extend(words(before));
        parts.push(HywayTextPart::Held(parsed_expression(held)));
        rest = after;
    }
    parts.extend(words(rest));
    parts
}
