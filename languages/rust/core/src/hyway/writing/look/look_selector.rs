use crate::hyway::writing::{found, refusal, Written};
use crate::patterns::naming_conventions::camel_case;

const BOARD: &str = "board";
const HOVERED: &str = "hovered";

/// The parts of a page a look may speak of, and what finds each in the page's HTML.
const PARTS: [(&str, &str); 19] = [
    ("page", "body"),
    ("header", "header"),
    ("title", "h1"),
    ("numbers", ".score"),
    ("values", ".score b"),
    ("buttons", "header button"),
    ("links", ".engine a"),
    ("answer", ".answer"),
    (BOARD, ".stage"),
    ("message", ".message"),
    ("controls", ".controls button"),
    ("settings", ".settings"),
    ("fields", ".settings input"),
    ("settings button", ".settings button"),
    ("help", ".help"),
    ("overlay", ".overlay"),
    ("overlay text", ".overlay p"),
    ("overlay button", ".overlay button"),
    ("guide", ".guide li"),
];

/// The word of `status is won`.
fn status(state: &str) -> Option<&str> {
    let word = state.strip_prefix("status is ")?;
    let is_letter = |c: char| c.is_ascii_lowercase();
    let is_word = word.starts_with(is_letter) && word.chars().all(|c| is_letter(c) || c == ' ');
    is_word.then_some(word)
}

/// What finds a part of the page in CSS, in a `state` where that is not "": `hovered`, or for the
/// board `status is won`, by what the page puts in its `data-status`. Fails for a part a page does
/// not have and a state it is never in.
pub fn look_selector(name: &str, state: &str) -> Written {
    let part = PARTS.iter().find(|(part, _)| *part == name);
    let (_, selector) = found(part, || format!("\"{name}\" in a page's look"))?;
    if state.is_empty() {
        return Ok((*selector).to_owned());
    }
    if state == HOVERED {
        return Ok(format!("{selector}:hover"));
    }
    match status(state).filter(|_| name == BOARD) {
        Some(status) => Ok(format!(
            "{selector}[data-status=\"{}\"]",
            camel_case(status)
        )),
        None => Err(refusal(format!(
            "hyway cannot tell when \"{name}\" is \"{state}\" in a page's look"
        ))),
    }
}
