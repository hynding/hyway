use super::look_colour;
use crate::hyway::named_words::is_word;
use crate::hyway::page::HywayLookColour;
use crate::hyway::parsing::{plain_captured_parts, plain_captures, Part};
use crate::hyway::writing::{refusal, Written};
use Part::{Every, Is, Longest};

const NUMBER: Part = Every(|c| c.is_ascii_digit() || c == '.');
const FONTS: &str = "Helvetica, Arial, sans-serif";

/// What each phrase comes to in CSS; `$1` and `$2` are its numbers.
const PHRASES: [(&[Part], &str); 16] = [
    (&[NUMBER, Is(" tall")], "font-size: $1px;"),
    (&[Is("bold")], "font-weight: 700;"),
    (&[Is("capitals")], "text-transform: uppercase;"),
    (&[Is("spaced")], "letter-spacing: 0.05em;"),
    (&[Is("centred")], "text-align: center;"),
    (&[NUMBER, Is(" round")], "border-radius: $1px;"),
    (
        &[NUMBER, Is(" round at the top")],
        "border-radius: $1px $1px 0 0;",
    ),
    (&[NUMBER, Is(" inside")], "padding: $1px;"),
    (
        &[NUMBER, Is(" by "), NUMBER, Is(" inside")],
        "padding: $1px $2px;",
    ),
    (&[NUMBER, Is(" apart")], "gap: $1px;"),
    (&[NUMBER, Is(" wide")], "width: $1px;"),
    (&[Is("at most "), NUMBER, Is(" wide")], "max-width: $1px;"),
    (&[Is("faded to "), NUMBER], "opacity: $1;"),
    (
        &[Is("shaded")],
        "box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);",
    ),
    (&[Is("stretched")], "flex: 1;"),
    (
        &[Is("under their labels")],
        "display: block; margin-left: 0;",
    ),
];

/// What a phrase that names no colour and no font comes to.
fn plain_declaration(phrase: &str) -> Option<String> {
    let mut phrases = PHRASES.iter();
    phrases.find_map(|(pattern, declaration)| {
        let numbers = plain_captured_parts(pattern, phrase)?;
        let numbers = numbers.iter().enumerate();
        Some(
            numbers.fold((*declaration).to_owned(), |written, (place, number)| {
                written.replace(&format!("${}", place + 1), number)
            }),
        )
    })
}

/// The font `in Trebuchet MS` asks for, whose name is in quotes when it has several words.
fn font_declaration(phrase: &str) -> Option<String> {
    let font = phrase.strip_prefix("in ")?;
    let is_named = |word: &str| !word.is_empty() && word.chars().all(|c| is_word(c) || c == '-');
    let is_font = font.starts_with(|c: char| c.is_ascii_alphabetic());
    if !is_font || !font.split(' ').all(is_named) {
        return None;
    }
    Some(if font.contains(' ') {
        format!("font-family: \"{font}\", {FONTS};")
    } else {
        format!("font-family: {font}, {FONTS};")
    })
}

/// What a part lies on: a colour, or one that runs into another from the middle of its top edge.
fn paint(colours: &[HywayLookColour], text: &str) -> Option<String> {
    let run = plain_captures(&[Is("from "), Longest, Is(" to "), Longest], text);
    let Some([from, to]) = run else {
        return look_colour(colours, text);
    };
    let (first, last) = (look_colour(colours, from)?, look_colour(colours, to)?);
    Some(format!(
        "radial-gradient(circle at 50% 0%, {first}, {last} 70%)"
    ))
}

/// What `white on #4a752c`, `white` or `on black at 0.45` comes to.
fn painted_declarations(colours: &[HywayLookColour], phrase: &str) -> Option<String> {
    let both = plain_captures(&[Longest, Is(" on "), Longest], phrase);
    let (ink, ground) = match (both, phrase.strip_prefix("on ")) {
        (Some([ink, ground]), _) => (Some(ink), Some(ground)),
        (None, Some(ground)) => (None, Some(ground)),
        (None, None) => (Some(phrase), None),
    };
    let mut declarations = Vec::new();
    if let Some(ink) = ink {
        declarations.push(format!("color: {};", look_colour(colours, ink)?));
    }
    if let Some(ground) = ground {
        declarations.push(format!("background: {};", paint(colours, ground)?));
    }
    Some(declarations.join(" "))
}

/// What a line in a colour round a part comes to: one it makes room for, or one that lies outside.
fn line_declaration(colours: &[HywayLookColour], phrase: &str) -> Option<String> {
    if let Some(lined) = phrase.strip_prefix("lined ") {
        let colour = look_colour(colours, lined)?;
        return Some(format!("border: 1px solid {colour};"));
    }
    let colour = look_colour(colours, phrase.strip_prefix("ringed ")?)?;
    Some(format!("box-shadow: 0 0 0 3px {colour};"))
}

/// What a phrase of a part comes to in CSS: `28 tall`, `8 round at the top`, `white on #4a752c`,
/// `on from sky to sea`, `lined ice`. Fails for any other phrase.
pub fn look_declarations(colours: &[HywayLookColour], phrase: &str) -> Written {
    plain_declaration(phrase)
        .or_else(|| font_declaration(phrase))
        .or_else(|| line_declaration(colours, phrase))
        .or_else(|| painted_declarations(colours, phrase))
        .ok_or_else(|| refusal(format!("hyway cannot read \"{phrase}\" in a look")))
}
