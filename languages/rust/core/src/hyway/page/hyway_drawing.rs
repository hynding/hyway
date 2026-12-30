use std::collections::BTreeSet;

use super::{HywayAction, HywayDrawingTrait, HywayMotion, HywayPosed};
use crate::hyway::{HywayExpression, HywayPair, HywayTextPart};

/// What a `draw` sentence says of its picture. A picture fills one cell unless it says how wide or
/// high it is; one of them alone counts for both, but for the height, which leaves the width at a
/// cell.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HywayDrawing {
    /// The picture's name, with values in it.
    pub picture: Vec<HywayTextPart>,
    /// The cell it is on, or a place between cells as a new grid point.
    pub at: HywayExpression,
    /// How many cells wide it is.
    pub wide: Option<HywayExpression>,
    /// How many cells high it is.
    pub high: Option<HywayExpression>,
    /// What it is turned to face.
    pub turn: Option<HywayExpression>,
    /// What tells a picture that slides from the others.
    pub id: Option<HywayExpression>,
    /// What fills the blanks the picture's file leaves open.
    pub blanks: Vec<HywayPair>,
    /// What a press of it does.
    pub pressed: Option<HywayAction>,
    /// What a swipe from it does, handed the way it goes.
    pub swiped: Option<HywayAction>,
    /// What a screen reader calls it.
    pub named: Option<Vec<HywayTextPart>>,
    /// It shakes once when this holds.
    pub shaking: Option<HywayExpression>,
    /// It glows once when this holds.
    pub glowing: Option<HywayExpression>,
    /// The pose it is in.
    pub posed: Option<HywayPosed>,
    /// How far to the left one that is repeated across the board has moved.
    pub scrolled_by: Option<HywayExpression>,
    /// How much of what lies under it it hides.
    pub faded: Option<HywayExpression>,
    /// What it does by itself: the first of these whose condition holds.
    pub motions: Vec<HywayMotion>,
    /// What else is said of it.
    pub traits: BTreeSet<HywayDrawingTrait>,
}
