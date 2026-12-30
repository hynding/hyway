use std::collections::BTreeMap;

use super::{
    amount, picture_lines, picture_refusal, PictureDrawer, PictureLine, PicturePaints, PictureSize,
    INDENT,
};
use crate::data_formats::json::number_text;
use crate::hyway::page::HywayArtwork;
use crate::hyway::writing::Written;

const FRAME: &str = "frame";
/// Shapes are only filled and lined where they say so, and their lines end round.
const ROOT_STYLE: &str = "fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"";
/// Sums of the numbers in a picture are kept to thousandths.
const THOUSAND: f64 = 1000.0;
const HALF: f64 = 0.5;

/// A number to thousandths, halves up as `Math.round` has them.
fn rounded(number: f64) -> String {
    number_text((number * THOUSAND + HALF).floor() / THOUSAND)
}

fn view_box(wide: &str, high: &str, around: &str) -> String {
    if around.is_empty() {
        return format!("0 0 {wide} {high}");
    }
    let room = 2.0 * amount(around);
    let [width, height] = [wide, high].map(|side| rounded(amount(side) + room));
    format!("-{around} -{around} {width} {height}")
}

fn definition_lines(paints: &PicturePaints) -> Vec<String> {
    let definitions = paints.definitions();
    let mut lines: Vec<String> = definitions
        .map(|line| format!("{INDENT}{INDENT}{line}"))
        .collect();
    if !lines.is_empty() {
        lines.insert(0, format!("{INDENT}<defs>"));
        lines.push(format!("{INDENT}</defs>"));
    }
    lines
}

/// Each frame's lines as a group of their own, one frame's width further than the last.
fn frame_lines(frames: Vec<PictureLine>, wide: f64) -> Written<Vec<PictureLine>> {
    let mut start = 0.0;
    let mut lines = Vec::with_capacity(frames.len());
    for PictureLine { text, inner } in frames {
        if text != FRAME {
            return Err(picture_refusal(&text));
        }
        let text = format!("together at {} across", rounded(start));
        lines.push(PictureLine { text, inner });
        start += wide;
    }
    Ok(lines)
}

/// The SVG of a picture that is `size` large and has the lines after that one drawn on it, with
/// `values` in its blanks. One of several `frame` holds them side by side, and says how large it is,
/// which a page reads their places from. Fails for whatever a line that draws it fails for.
pub fn picture_svg(
    artwork: &HywayArtwork,
    (size, lines): (&PictureSize, &[&str]),
    values: &BTreeMap<String, String>,
) -> Written {
    let PictureSize { wide, high, around } = size;
    let mut drawn = picture_lines(lines, values)?;
    let mut whole = (*wide).to_owned();
    let mut said = String::new();
    if drawn.first().is_some_and(|line| line.text == FRAME) {
        let wide = amount(wide);
        whole = rounded(drawn.iter().map(|_| wide).sum());
        said = format!(" width=\"{whole}\" height=\"{high}\"");
        drawn = frame_lines(drawn, wide)?;
    }
    let mut drawer = PictureDrawer::new(artwork);
    let elements = drawer.elements(&drawn)?;
    let view = view_box(&whole, high, around);
    let mut svg = vec![format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\"{said} viewBox=\"{view}\" {ROOT_STYLE}>"
    )];
    svg.extend(definition_lines(&drawer.paints));
    svg.extend(elements.iter().map(|line| format!("{INDENT}{line}")));
    svg.extend(["</svg>".to_owned(), String::new()]);
    Ok(svg.join("\n"))
}
