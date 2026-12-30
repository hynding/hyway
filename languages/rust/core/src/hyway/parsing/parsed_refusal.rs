use super::captures::{captures, Part};
use super::guard::{guard, GUARD_WORDS};
use super::text_parts;
use crate::hyway::{HywayGuard, HywaySentence, HywaySentenceKind};
use Part::{Is, Longest, OneOf, Quoted};

fn refusal(line: &str, message: &str, guard: Option<HywayGuard>) -> HywaySentence {
    HywaySentence {
        text: line.to_owned(),
        guard,
        kind: HywaySentenceKind::Refuse(text_parts(message)),
    }
}

/// Reads a line that refuses what the item was given: `But refuses when ... with "..."` before its
/// `Then` (or one more after `And`), or `refuse with "..." when ...` among its sentences.
pub fn parsed_refusal(line: &str) -> Option<HywaySentence> {
    let start = OneOf(&["But refuses", "And"]);
    let opening = [
        start,
        GUARD_WORDS,
        Longest,
        Is(" with \""),
        Quoted,
        Is("\""),
    ];
    if let Some([_, words, condition, message]) = captures(&opening, line) {
        return Some(refusal(line, message, Some(guard(words, condition))));
    }
    let plain = [Is("refuse with \""), Quoted, Is("\"")];
    if let Some([message]) = captures(&plain, line) {
        return Some(refusal(line, message, None));
    }
    let [start, message, end] = plain;
    let guarded = [start, message, end, GUARD_WORDS, Longest];
    let [message, words, condition] = captures(&guarded, line)?;
    Some(refusal(line, message, Some(guard(words, condition))))
}
