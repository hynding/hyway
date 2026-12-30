use super::{amount, is_amount, is_place, PictureShape, ShapeKind};
use crate::data_formats::json::number_text;

const HALF: f64 = 0.5;

/// How a shape is moved, turned and squashed.
pub struct ShapeTransform<'l> {
    /// The attribute that says it; `None` for a shape that is not.
    pub attribute: Option<String>,
    /// The phrases that say nothing of that.
    pub rest: Vec<&'l str>,
}

/// Where a shape turns about when it does not say: its middle, or its place for one that is moved.
fn middle(shape: &PictureShape) -> String {
    if shape.kind.is_moved() {
        return String::new();
    }
    let (across, down) = (shape.measured("across"), shape.measured("down"));
    if shape.kind != ShapeKind::Box {
        return format!(" {across} {down}");
    }
    let half_way = |start: &str, side: &str| number_text(amount(start) + amount(side) * HALF);
    let left = half_way(across, shape.measured("wide"));
    let top = half_way(down, shape.measured("high"));
    format!(" {left} {top}")
}

/// `turned 30`, or `turned -9 about 50 60`.
fn turn(shape: &PictureShape, phrase: &str) -> Option<String> {
    let turned = phrase.strip_prefix("turned ")?;
    let Some((angle, about)) = turned.split_once(" about ") else {
        return is_place(turned).then(|| format!("rotate({turned}{})", middle(shape)));
    };
    let (across, down) = about.split_once(' ')?;
    let is_turn = [angle, across, down].into_iter().all(is_place);
    is_turn.then(|| format!("rotate({angle} {across} {down})"))
}

fn squash(phrase: &str) -> Option<String> {
    let share = phrase.strip_prefix("squashed to ")?;
    is_amount(share).then(|| format!("scale(1 {share})"))
}

/// How a shape is moved, turned and squashed, and what else it says.
pub fn shape_transform<'l>(shape: &PictureShape<'l>) -> ShapeTransform<'l> {
    let (across, down) = (shape.measured("across"), shape.measured("down"));
    let mut steps = Vec::new();
    let mut rest = Vec::new();
    if shape.kind.is_moved() && (across != "0" || down != "0") {
        steps.push(format!("translate({across} {down})"));
    }
    for phrase in &shape.says {
        match turn(shape, phrase).or_else(|| squash(phrase)) {
            Some(step) => steps.push(step),
            None => rest.push(*phrase),
        }
    }
    let attribute = (!steps.is_empty()).then(|| format!("transform=\"{}\"", steps.join(" ")));
    ShapeTransform { attribute, rest }
}
