use std::collections::BTreeMap;

use super::{is_blank, is_place, picture_refusal, PictureShape, ShapeKind};
use crate::hyway::page::HywayArtwork;
use crate::hyway::writing::Written;

const SEPARATOR: &str = ", ";
/// The shapes a word names, which take nothing but their place.
const PLAIN: [(&str, ShapeKind); 4] = [
    ("box", ShapeKind::Box),
    ("circle", ShapeKind::Circle),
    ("oval", ShapeKind::Oval),
    ("together", ShapeKind::Together),
];
const MEASURES: [&str; 7] = ["across", "down", "wide", "high", "round", "tall", "thick"];

/// What a line starts with: a shape, what it takes and its place.
type Start<'l> = (ShapeKind, &'l str, &'l str);

/// Whether a comma with `rest` after it parts what is said of a shape, which one in the words of a
/// text or in `hsl(...)` does not.
fn is_parting(rest: &str) -> bool {
    let next = rest.find(['(', ')', '"']).map(|place| &rest[place..]);
    let is_in_parentheses = next.is_some_and(|next| next.starts_with(')'));
    let is_in_quotes = rest.matches('"').count() % 2 == 1;
    !is_in_parentheses && !is_in_quotes
}

/// What is said of a shape, by the commas that part it.
fn phrases(line: &str) -> Vec<&str> {
    let mut read = Vec::new();
    let mut start = 0;
    for (place, _) in line.match_indices(SEPARATOR) {
        let next = place + SEPARATOR.len();
        if is_parting(&line[next..]) {
            read.push(&line[start..place]);
            start = next;
        }
    }
    read.push(&line[start..]);
    read
}

/// The ` at 3 across` that `rest` is, without its space, or "" for no more than that.
fn place(rest: &str) -> Option<&str> {
    if rest.is_empty() {
        return Some("");
    }
    let place = rest.strip_prefix(' ')?;
    let said = place.strip_prefix("at ")?;
    (!said.is_empty()).then_some(place)
}

fn plain_start(text: &str) -> Option<Start<'_>> {
    let mut plain = PLAIN.iter();
    plain.find_map(|(word, kind)| Some((*kind, "", place(text.strip_prefix(word)?)?)))
}

/// The start of a shape that holds something: its points, its curves or its words.
fn holding_start(text: &str) -> Option<Start<'_>> {
    let taking = [(ShapeKind::Line, "line from "), (ShapeKind::Path, "path ")];
    let taken = taking.iter().find_map(|(kind, start)| {
        let subject = text.strip_prefix(start)?;
        (!subject.is_empty()).then_some((*kind, subject, ""))
    });
    taken.or_else(|| {
        let words = text.strip_prefix("text \"")?;
        words.rmatch_indices('"').find_map(|(end, quote)| {
            let place = place(&words[end + quote.len()..])?;
            Some((ShapeKind::Text, &words[..end], place))
        })
    })
}

fn part_start<'l>(text: &'l str, artwork: &HywayArtwork) -> Option<Start<'l>> {
    let mut ends = text.match_indices(" at ").map(|(end, _)| end);
    let placed = ends.find_map(|end| Some((&text[..end], place(&text[end..])?)));
    let (name, place) = placed
        .filter(|(name, _)| !name.is_empty())
        .unwrap_or((text, ""));
    let is_part = artwork.pictures.iter().any(|picture| picture.name == name);
    is_part.then_some((ShapeKind::Part, name, place))
}

/// A number, or the blank of one, and what it measures: `at 4 across`, `{side} wide`.
fn measure(phrase: &str) -> Option<(&str, &str)> {
    let phrase = phrase.strip_prefix("at ").unwrap_or(phrase);
    let (number, measure) = phrase.rsplit_once(' ')?;
    let is_number = is_place(number) || is_blank(number);
    (is_number && MEASURES.contains(&measure)).then_some((measure, number))
}

/// Reads a line that draws a shape: `box at 4 across, 4 down, 92 wide, 92 high, 30 round, filled
/// #4674e9`. An ink stands for what the file says it is. Fails for a line that starts with no shape
/// and no part of the file.
pub fn parsed_shape<'l>(line: &'l str, artwork: &'l HywayArtwork) -> Written<PictureShape<'l>> {
    let said = phrases(line);
    let (kind, subject, place) = plain_start(said[0])
        .or_else(|| holding_start(said[0]))
        .or_else(|| part_start(said[0], artwork))
        .ok_or_else(|| picture_refusal(line))?;
    let place = Some(place).filter(|place| !place.is_empty());
    let mut shape = PictureShape {
        kind,
        subject,
        measures: BTreeMap::new(),
        says: Vec::new(),
        line,
    };
    for phrase in place.into_iter().chain(said[1..].iter().copied()) {
        let ink = artwork.inks.get(phrase);
        let meant = ink.map_or_else(|| vec![phrase], |ink| phrases(ink));
        for phrase in meant {
            match measure(phrase) {
                Some((measure, number)) => {
                    shape.measures.insert(measure, number);
                }
                None => shape.says.push(phrase),
            }
        }
    }
    Ok(shape)
}
