use super::{formatted_pairs, Line};
use crate::hyway::named_words::is_word;

const WORDS: [&str; 18] = [
    "let",
    "when",
    "otherwise",
    "give",
    "set",
    "add",
    "take",
    "remove",
    "draw",
    "emit",
    "do",
    "stop",
    "refuse",
    "each",
    "expect",
    "fill",
    "native",
    "where",
];
const JOINT: &str = "And ";
/// The head of a value's fields on lines of their own: `emit move with:`.
const PAIRS_HEAD: &str = "with:";
const DRAWING: &str = "draw ";
/// What fills the blanks of a picture, on a line under its drawing: `with high -> 2`.
const BLANKS: &str = "with ";

/// The sentence with its first word in lowercase, when hyway knows the word.
fn lowered(text: &str) -> String {
    let word = text.split(char::is_whitespace).next().unwrap_or("");
    let lower = word.to_ascii_lowercase();
    let is_capitalized = word
        .strip_prefix(|c: char| c.is_ascii_uppercase())
        .is_some_and(|rest| rest.chars().all(|c| c.is_ascii_lowercase()));
    if is_capitalized && WORDS.contains(&lower.as_str()) {
        format!("{lower}{}", &text[word.len()..])
    } else {
        text.to_owned()
    }
}

/// The line with `->` after its name, for the `:` that is accepted there.
fn arrowed_name(text: &str) -> Option<String> {
    let is_name = |c: char| c.is_ascii_lowercase() || c.is_ascii_digit() || c == ' ';
    let (name, rest) = text.split_once(':')?;
    let is_pair = !name.is_empty() && name.chars().all(is_name);
    let is_pair = is_pair && (rest.is_empty() || rest.starts_with(' '));
    is_pair.then(|| format!("{name} ->{rest}"))
}

fn pair_line(Line { text, inner }: Line) -> Line {
    Line {
        text: formatted_pairs(&arrowed_name(&text).unwrap_or(text)),
        inner: inner.into_iter().map(pair_line).collect(),
    }
}

fn is_pairs_head(text: &str) -> bool {
    let before = text.strip_suffix(PAIRS_HEAD);
    before.is_some_and(|before| !before.ends_with(is_word))
}

/// What a drawing does: its blanks are pairs, and the rest is kept, since it may hold bare text.
fn ending_line(Line { text, inner }: Line) -> Line {
    let text = if text.starts_with(BLANKS) {
        formatted_pairs(&text)
    } else {
        text
    };
    Line { text, inner }
}

fn formatted_inner(text: &str, inner: Vec<Line>) -> Vec<Line> {
    if text.starts_with(DRAWING) {
        inner.into_iter().map(ending_line).collect()
    } else if is_pairs_head(text) {
        inner.into_iter().map(pair_line).collect()
    } else {
        formatted_sentences(inner)
    }
}

/// Sentences in the words `hyway format` writes: no `And` before one, its first word in lowercase
/// and `->` in its pairs, at every depth.
pub fn formatted_sentences(lines: Vec<Line>) -> Vec<Line> {
    let sentences = lines.into_iter().map(|Line { text, inner }| {
        let text = lowered(text.strip_prefix(JOINT).unwrap_or(&text));
        Line {
            inner: formatted_inner(&text, inner),
            text: formatted_pairs(&text),
        }
    });
    sentences.collect()
}
