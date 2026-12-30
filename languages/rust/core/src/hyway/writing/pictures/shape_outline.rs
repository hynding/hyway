use super::{amount, picture_refusal, PictureShape, ShapeKind};
use crate::data_formats::json::number_text;
use crate::hyway::writing::Written;

const HALF: f64 = 0.5;
const TEXT_STYLE: &str = "font-family=\"Helvetica, Arial, sans-serif\" text-anchor=\"middle\" dominant-baseline=\"central\" paint-order=\"stroke\"";

fn half(number: &str) -> String {
    number_text(amount(number) * HALF)
}

fn box_attributes(shape: &PictureShape) -> Vec<String> {
    let (across, down) = (shape.measured("across"), shape.measured("down"));
    let mut attributes = Vec::new();
    if across != "0" {
        attributes.push(format!("x=\"{across}\""));
    }
    if down != "0" {
        attributes.push(format!("y=\"{down}\""));
    }
    let (wide, high) = (shape.measured("wide"), shape.measured("high"));
    attributes.push(format!("width=\"{wide}\" height=\"{high}\""));
    // Lines join in a point at a box's square corners, and nowhere else.
    attributes.push(shape.measures.get("round").map_or_else(
        || "stroke-linejoin=\"miter\"".to_owned(),
        |round| format!("rx=\"{round}\""),
    ));
    attributes
}

/// What gives the outline of a shape of its kind.
fn kind_attributes(shape: &PictureShape) -> Vec<String> {
    let (across, down) = (shape.measured("across"), shape.measured("down"));
    let middle = format!("cx=\"{across}\" cy=\"{down}\"");
    match shape.kind {
        ShapeKind::Box => box_attributes(shape),
        ShapeKind::Circle => vec![middle, format!("r=\"{}\"", shape.measured("round"))],
        ShapeKind::Oval => {
            let (wide, high) = (shape.measured("wide"), shape.measured("high"));
            vec![
                middle,
                format!("rx=\"{}\" ry=\"{}\"", half(wide), half(high)),
            ]
        }
        ShapeKind::Line => vec![format!(
            "points=\"{}\"",
            shape.subject.replace(" to ", ", ")
        )],
        ShapeKind::Path => vec![format!("d=\"{}\"", shape.subject)],
        ShapeKind::Text => vec![
            format!("x=\"{across}\" y=\"{down}\""),
            TEXT_STYLE.to_owned(),
            format!("font-size=\"{}\"", shape.measured("tall")),
        ],
        ShapeKind::Together | ShapeKind::Part => Vec::new(),
    }
}

/// The attributes that give a shape's outline. Fails for a shape that does not say how large it is,
/// or says what its kind does not have.
pub fn shape_outline(shape: &PictureShape) -> Written<Vec<String>> {
    let PictureShape { kind, measures, .. } = shape;
    let mut needed = kind.needed().iter();
    let is_whole = needed.all(|measure| measures.contains_key(measure));
    if !is_whole || !measures.keys().all(|measure| kind.is_measured(measure)) {
        return Err(picture_refusal(shape.line));
    }
    let mut attributes = kind_attributes(shape);
    let thick = measures.get("thick");
    attributes.extend(thick.map(|thick| format!("stroke-width=\"{thick}\"")));
    Ok(attributes)
}
