use std::collections::BTreeSet;

use super::is_drawing_ending_read;
use crate::hyway::page::{HywayDrawing, HywayDrawingTrait};
use crate::hyway::parsing::captures::{captured_parts, captures, Part};
use crate::hyway::parsing::{masked, parsed_expression, text_parts};
use crate::hyway::{HywayExpression, HywayPair};
use Part::{Is, Longest, LongestWithout, Shortest};

const COMMA: &str = ", ";
/// The endings that may follow a comma; the others stand on lines of their own.
const SHORT_ENDINGS: [&str; 7] = [
    "centred",
    "standing",
    "sliding",
    "popping in",
    "dropping in",
    "fading out",
    "once",
];
/// What follows the words of a short ending, when it does not end the sentence.
const ENDING_STOPS: [&str; 2] = [",", " as "];
/// The endings that may follow a comma and say more.
const LONG_ENDINGS: [&str; 2] = ["turned to ", "scrolling by "];

/// Where a picture is and what it measures.
struct Placed<'t> {
    at: HywayExpression,
    wide: Option<&'t str>,
    high: Option<&'t str>,
    traits: BTreeSet<HywayDrawingTrait>,
}

fn is_ending_start(text: &str) -> bool {
    let is_short = SHORT_ENDINGS.iter().any(|ending| {
        text.strip_prefix(ending).is_some_and(|rest| {
            rest.is_empty() || ENDING_STOPS.iter().any(|stop| rest.starts_with(stop))
        })
    });
    is_short || LONG_ENDINGS.iter().any(|ending| text.starts_with(ending))
}

/// What stands before the first ending of `text`, and the endings.
fn place_and_endings(text: &str) -> (&str, Vec<&str>) {
    let read = masked(text);
    let mut parts = Vec::new();
    let mut start = 0;
    for (comma, _) in read.match_indices(COMMA) {
        let next = comma + COMMA.len();
        if is_ending_start(&read[next..]) {
            parts.push(&text[start..comma]);
            start = next;
        }
    }
    parts.push(&text[start..]);
    let endings = parts.split_off(1);
    (parts[0], endings)
}

/// Reads a cell, which may go on with what the picture on it measures.
fn placed_on_cell(text: &str) -> Placed<'_> {
    let side = LongestWithout(",");
    let both = [Longest, Is(COMMA), side, Is(" wide, "), side, Is(" high")];
    let captured = captured_parts(&both, text)
        .or_else(|| captured_parts(&[Longest, Is(COMMA), side, Is(" wide")], text));
    let captured = captured.unwrap_or_else(|| vec![text]);
    Placed {
        at: parsed_expression(captured[0]),
        wide: captured.get(1).copied(),
        high: captured.get(2).copied(),
        traits: BTreeSet::new(),
    }
}

/// What a place between cells says after its `down`: how wide and how high the picture is.
fn measures(text: &str) -> Option<[Option<&str>; 2]> {
    if text.is_empty() {
        return Some([None, None]);
    }
    let both = [Is(COMMA), Shortest, Is(" wide, "), Shortest, Is(" high")];
    if let Some([wide, high]) = captures(&both, text) {
        return Some([Some(wide), Some(high)]);
    }
    if let Some([wide]) = captures(&[Is(COMMA), Shortest, Is(" wide")], text) {
        return Some([Some(wide), None]);
    }
    let [high] = captures(&[Is(COMMA), Shortest, Is(" high")], text)?;
    Some([None, Some(high)])
}

/// Reads a place between cells: `<number> across, <number> down`, and what the picture measures.
fn placed_between(text: &str) -> Option<Placed<'_>> {
    const DOWN: &str = " down";
    let [across, rest] = captures(&[Shortest, Is(" across, "), Longest], text)?;
    let (down, [wide, high]) = rest.match_indices(DOWN).find_map(|(end, _)| {
        let measures = measures(&rest[end + DOWN.len()..])?;
        (end > 0).then_some((&rest[..end], measures))
    })?;
    let pair = |name: &str, value: &str| HywayPair {
        name: name.to_owned(),
        value: parsed_expression(value),
    };
    Some(Placed {
        at: HywayExpression::Make {
            type_name: "grid point".to_owned(),
            pairs: vec![pair("x", across), pair("y", down)],
        },
        wide,
        high,
        traits: BTreeSet::from([HywayDrawingTrait::Between]),
    })
}

/// Reads `draw <picture> at <place>` with the endings after its commas, such as `sliding`; `None`
/// for any other sentence. The place is a grid point, or `<number> across, <number> down`, and
/// either may go on with how many cells `wide` and `high` the picture is.
pub fn parsed_drawing(text: &str) -> Option<HywayDrawing> {
    let [name, rest] = captures(&[Is("draw "), Shortest, Is(" at "), Longest], text)?;
    let (place, endings) = place_and_endings(rest);
    let placed = placed_between(place).unwrap_or_else(|| placed_on_cell(place));
    let mut drawing = HywayDrawing {
        picture: text_parts(name),
        at: placed.at,
        wide: placed.wide.map(parsed_expression),
        high: placed.high.map(parsed_expression),
        turn: None,
        id: None,
        blanks: Vec::new(),
        pressed: None,
        swiped: None,
        named: None,
        shaking: None,
        glowing: None,
        posed: None,
        scrolled_by: None,
        faded: None,
        motions: Vec::new(),
        traits: placed.traits,
    };
    for ending in endings {
        is_drawing_ending_read(&mut drawing, ending);
    }
    Some(drawing)
}
