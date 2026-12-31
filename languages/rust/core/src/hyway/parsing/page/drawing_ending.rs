use super::{parsed_action, parsed_motion};
use crate::hyway::page::{HywayDrawing, HywayDrawingTrait, HywayPosed};
use crate::hyway::parsing::captures::{captures, Part};
use crate::hyway::parsing::{parsed_expression, parsed_pairs, text_parts};
use crate::hyway::HywayExpression;

/// Has a drawing say what the rest of one of its endings says.
type Saying = fn(&mut HywayDrawing, &str);

/// The ending of a picture that slides and goes by its own name.
const SLIDING: &str = "sliding";

/// The other endings that are no more than their words.
const PLAIN: [(&str, HywayDrawingTrait); 6] = [
    ("centred", HywayDrawingTrait::Centred),
    ("standing", HywayDrawingTrait::Standing),
    ("popping in", HywayDrawingTrait::PoppingIn),
    ("dropping in", HywayDrawingTrait::DroppingIn),
    ("fading out", HywayDrawingTrait::FadingOut),
    ("once", HywayDrawingTrait::Once),
];

/// The endings that begin with these words, and what the rest of each says.
const SAYINGS: [(&str, Saying); 10] = [
    ("scrolling by ", |drawing, rest| {
        drawing.scrolled_by = Some(parsed_expression(rest));
    }),
    ("turned to ", |drawing, rest| {
        drawing.turn = Some(parsed_expression(rest));
    }),
    ("sliding as ", |drawing, rest| {
        drawing.id = Some(parsed_expression(rest));
    }),
    ("with ", |drawing, rest| drawing.blanks = parsed_pairs(rest)),
    ("faded to ", |drawing, rest| {
        drawing.faded = Some(parsed_expression(rest));
    }),
    ("pressed: ", |drawing, rest| {
        drawing.pressed = Some(parsed_action(rest.trim_start()));
    }),
    ("swiped: ", |drawing, rest| {
        drawing.swiped = Some(parsed_action(rest.trim_start()));
    }),
    ("named: ", |drawing, rest| {
        drawing.named = Some(text_parts(rest.trim_start()));
    }),
    ("shaking when ", |drawing, rest| {
        drawing.shaking = Some(parsed_expression(rest));
    }),
    ("glowing when ", |drawing, rest| {
        drawing.glowing = Some(parsed_expression(rest));
    }),
];

/// Reads `posed: <pose>, for <ticks>`.
fn posed(text: &str) -> Option<HywayPosed> {
    let pattern = [Part::Longest, Part::Is(", for "), Part::Longest];
    let [pose, ticks] = captures(&pattern, text.strip_prefix("posed: ")?)?;
    Some(HywayPosed {
        pose: parsed_expression(pose.trim_start()),
        ticks: parsed_expression(ticks),
    })
}

/// Has `drawing` say what `text`, one ending of its sentence, says of it, such as `centred` or
/// `pressed: select queue with place`. Says whether it is one.
pub fn is_drawing_ending_read(drawing: &mut HywayDrawing, text: &str) -> bool {
    if text == SLIDING {
        drawing.id = Some(HywayExpression::Text(drawing.picture.clone()));
    } else if let Some((_, said)) = PLAIN.iter().find(|(words, _)| *words == text) {
        drawing.traits.insert(*said);
    } else if let Some(motion) = parsed_motion(text) {
        drawing.motions.push(motion);
    } else if let Some(posed) = posed(text) {
        drawing.posed = Some(posed);
    } else {
        let saying = SAYINGS.iter().find_map(|(start, saying)| {
            let rest = text.strip_prefix(start)?;
            (!rest.is_empty()).then_some((saying, rest))
        });
        let Some((saying, rest)) = saying else {
            return false;
        };
        saying(drawing, rest);
    }
    true
}
