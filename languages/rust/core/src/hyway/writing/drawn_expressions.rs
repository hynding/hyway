use super::expressions::{held_parts, pair_values};
use super::refusal;
use super::scope::Scope;
use crate::hyway::page::{HywayDrawing, HywayMotion, HywayMotionPlace};
use crate::hyway::{HywayError, HywayExpression, HywaySentence};

/// A refusal of a `draw` in an item, since only a board draws.
pub fn stray_drawing(scope: &Scope, sentence: &HywaySentence) -> HywayError {
    let (text, phrase) = (&sentence.text, &scope.item.phrase);
    refusal(format!(
        "hyway cannot write \"{text}\" in \"{phrase}\": only a board draws"
    ))
}

/// The expressions a motion of a drawn picture says.
fn motion_expressions(motion: &HywayMotion) -> impl Iterator<Item = &HywayExpression> {
    let place = motion.place.as_ref().map(|place| match place {
        HywayMotionPlace::To(value) | HywayMotionPlace::From(value) => value,
    });
    [place, motion.after.as_ref(), motion.condition.as_ref()]
        .into_iter()
        .flatten()
}

/// The expressions a `draw` sentence says, in the order they are written out.
pub fn drawn_expressions(drawing: &HywayDrawing) -> Vec<&HywayExpression> {
    let sides = [
        Some(&drawing.at),
        drawing.wide.as_ref(),
        drawing.high.as_ref(),
        drawing.turn.as_ref(),
        drawing.id.as_ref(),
        drawing.shaking.as_ref(),
        drawing.glowing.as_ref(),
        drawing.scrolled_by.as_ref(),
        drawing.faded.as_ref(),
        drawing.posed.as_ref().map(|posed| &posed.pose),
        drawing.posed.as_ref().map(|posed| &posed.ticks),
    ];
    let actions = [&drawing.pressed, &drawing.swiped];
    let handed = actions.into_iter().flatten().flat_map(|does| &does.inputs);
    let mut drawn = held_parts(&drawing.picture);
    drawn.extend(sides.into_iter().flatten());
    drawn.extend(drawing.motions.iter().flat_map(motion_expressions));
    drawn.extend(pair_values(&drawing.blanks));
    drawn.extend(handed);
    drawn.extend(drawing.named.iter().flat_map(|named| held_parts(named)));
    drawn
}
