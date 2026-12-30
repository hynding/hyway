use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::guard::{guard, GUARD_WORDS};
use crate::hyway::HywayGuard;

/// A text parted from its trailing `when` or `unless`; no guard where it has none.
pub fn guarded_text(text: &str) -> (&str, Option<HywayGuard>) {
    match captures(&[Part::Shortest, GUARD_WORDS, Part::Longest], text) {
        Some([said, words, condition]) => (said, Some(guard(words, condition))),
        None => (text, None),
    }
}
