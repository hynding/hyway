use crate::hyway::page::{HywayMotion, HywayMotionPlace};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::parsed_expression;
use Part::{Is, Longest, OneOf, Shortest};

/// The motions that are no more than their words.
const ALONE: [&str; 7] = [
    "bursting",
    "blowing up",
    "freezing",
    "floating up",
    "rippling",
    "fading in",
    "breathing",
];

/// What a picture does and where it goes to or comes from.
fn moved(text: &str) -> Option<(&str, Option<HywayMotionPlace>)> {
    if ALONE.contains(&text) {
        return Some((text, None));
    }
    let towards = [OneOf(&["sliding", "nudging"]), Is(" to "), Longest];
    if let Some([word, target]) = captures(&towards, text) {
        return Some((word, Some(HywayMotionPlace::To(parsed_expression(target)))));
    }
    let falling = [OneOf(&["falling"]), Is(" from "), Longest];
    let [word, source] = captures(&falling, text)?;
    let place = HywayMotionPlace::From(parsed_expression(source));
    Some((word, Some(place)))
}

/// Reads what a picture does by itself, such as `sliding to <grid point>` or `bursting`, which may
/// go on with `after <number> ms` and `when <condition>`; `None` for any other text.
pub fn parsed_motion(text: &str) -> Option<HywayMotion> {
    let when = captures(&[Shortest, Is(" when "), Longest], text);
    let done = when.map_or(text, |[done, _]| done);
    let after = captures(&[Shortest, Is(" after "), Longest, Is(" ms")], done);
    let (word, place) = moved(after.map_or(done, |[moved, _]| moved))?;
    Some(HywayMotion {
        word: word.to_owned(),
        place,
        after: after.map(|[_, ms]| parsed_expression(ms)),
        condition: when.map(|[_, condition]| parsed_expression(condition)),
    })
}
