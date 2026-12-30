use super::quoted_parts;
use super::quoted_parts::TextStretch;
use crate::hyway::named_words::is_word;
use crate::hyway::parsing::word_start;
use crate::hyway::replaced_matches;

/// What the pairs of a sentence come after.
const PAIRS: &str = "with ";
const NEXT_PAIR: &str = ", ";
const EARLIER_ARROW: &str = ": ";

/// How long the name is that `text` starts with, which no `with` stands in.
fn name_length(text: &str) -> usize {
    let is_name = |c: char| c.is_ascii_lowercase() || c.is_ascii_digit() || c == ' ';
    let name = text.trim_start_matches(is_name);
    let length = text.len() - name.len();
    text.find(PAIRS).map_or(length, |start| start.min(length))
}

/// Pairs with `->` after each name, for the `:` that is accepted there.
fn arrowed(pairs: &str) -> String {
    replaced_matches(pairs, |before, rest| {
        let joint = [PAIRS, NEXT_PAIR]
            .into_iter()
            .find(|joint| rest.starts_with(joint))?;
        if joint == PAIRS && before.ends_with(is_word) {
            return None;
        }
        let name = &rest[joint.len()..];
        let name = &name[..name_length(name)];
        let start = &rest[..joint.len() + name.len()];
        let is_pair = !name.is_empty() && rest[start.len()..].starts_with(EARLIER_ARROW);
        is_pair.then(|| (start.len() + EARLIER_ARROW.len(), format!("{start} -> ")))
    })
}

/// A sentence with `->` in its pairs, for the `:` that is accepted there. A text in quotes is kept.
pub fn formatted_pairs(text: &str) -> String {
    let mut written = String::with_capacity(text.len());
    let mut has_pairs = false;
    for part in quoted_parts(text) {
        match part {
            TextStretch::Quoted(part) => written.push_str(part),
            TextStretch::Plain(part) if has_pairs => written.push_str(&arrowed(part)),
            TextStretch::Plain(part) => {
                let start = word_start(part, PAIRS);
                has_pairs = start.is_some();
                let (before, pairs) = part.split_at(start.unwrap_or(part.len()));
                written.push_str(before);
                written.push_str(&arrowed(pairs));
            }
        }
    }
    written
}
