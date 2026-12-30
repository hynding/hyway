use std::collections::BTreeMap;

use super::{
    is_place, paint_attributes, parsed_shape, picture_lines, picture_refusal, shape_outline,
    shape_transform, PictureLine, PicturePaints, PictureShape, PictureSize, ShapeKind,
    ShapeTransform, INDENT,
};
use crate::data_formats::json::number_text;
use crate::hyway::page::HywayArtwork;
use crate::hyway::writing::typescript::page::escaped_html;
use crate::hyway::writing::Written;

const FULL_TURN: u32 = 360;

/// How many times a shape is drawn, spread evenly round a point.
struct Repeat<'l> {
    times: u32,
    across: &'l str,
    down: &'l str,
}

/// `5 times about 50 50`.
fn repeat(phrase: &str) -> Option<Repeat<'_>> {
    let (times, about) = phrase.split_once(" times about ")?;
    let (across, down) = about.split_once(' ')?;
    let is_counted = times.chars().all(|c| c.is_ascii_digit());
    let is_repeat = is_counted && is_place(across) && is_place(down);
    let times = times.parse().ok().filter(|_| is_repeat)?;
    Some(Repeat {
        times,
        across,
        down,
    })
}

fn indented(lines: Vec<String>) -> impl Iterator<Item = String> {
    lines.into_iter().map(|line| format!("{INDENT}{line}"))
}

/// `opening` closed over what it holds, a line each.
fn holding(opening: &str, held: Vec<String>, tag: &str) -> Vec<String> {
    let mut lines = vec![format!("{opening}>")];
    lines.extend(indented(held));
    lines.push(format!("</{tag}>"));
    lines
}

/// Draws the lines of a file's pictures as the elements of an SVG, one to a line.
pub struct PictureDrawer<'a> {
    artwork: &'a HywayArtwork,
    /// What the shapes drawn so far are painted with.
    pub paints: PicturePaints,
    /// The parts being drawn, each in the one before it.
    open_parts: Vec<String>,
}

impl<'a> PictureDrawer<'a> {
    pub fn new(artwork: &'a HywayArtwork) -> Self {
        Self {
            artwork,
            paints: PicturePaints::default(),
            open_parts: Vec::new(),
        }
    }

    /// Fails for a line that is no shape, and for what it says that means nothing.
    pub fn elements(&mut self, lines: &[PictureLine]) -> Written<Vec<String>> {
        let mut elements = Vec::new();
        for line in lines {
            elements.extend(self.repeated(line)?);
        }
        Ok(elements)
    }

    fn repeated(&mut self, PictureLine { text, inner }: &PictureLine) -> Written<Vec<String>> {
        let mut shape = parsed_shape(text, self.artwork)?;
        let repeats = shape.says.iter().find_map(|phrase| repeat(phrase));
        shape.says.retain(|phrase| repeat(phrase).is_none());
        let element = self.element(&shape, inner)?;
        let Some(Repeat {
            times,
            across,
            down,
        }) = repeats
        else {
            return Ok(element);
        };
        let mut elements = Vec::new();
        for place in 0..times {
            if place == 0 {
                elements.extend(element.clone());
                continue;
            }
            let angle = number_text(f64::from(place * FULL_TURN) / f64::from(times));
            let opening = format!("<g transform=\"rotate({angle} {across} {down})\"");
            elements.extend(holding(&opening, element.clone(), "g"));
        }
        Ok(elements)
    }

    fn element(&mut self, shape: &PictureShape, inner: &[PictureLine]) -> Written<Vec<String>> {
        let tag = shape.kind.tag();
        let mut opening = vec![format!("<{tag}")];
        opening.extend(shape_outline(shape)?);
        let ShapeTransform { attribute, rest } = shape_transform(shape);
        for phrase in rest {
            let painted = paint_attributes(phrase, &mut self.paints);
            opening.push(painted.ok_or_else(|| picture_refusal(shape.line))?);
        }
        opening.extend(attribute);
        let opening = opening.join(" ");
        if shape.kind == ShapeKind::Text {
            let words = escaped_html(shape.subject);
            return Ok(vec![format!("{opening}>{words}</{tag}>")]);
        }
        Ok(match self.held(shape, inner)? {
            Some(held) => holding(&opening, held, tag),
            None => vec![format!("{opening}/>")],
        })
    }

    /// What a shape holds others for: those under it, or a part's own; `None` for one that does
    /// not.
    fn held(
        &mut self,
        shape: &PictureShape,
        inner: &[PictureLine],
    ) -> Written<Option<Vec<String>>> {
        match shape.kind {
            ShapeKind::Together => self.elements(inner).map(Some),
            _ if !inner.is_empty() => Err(picture_refusal(shape.line)),
            ShapeKind::Part => self.part(shape).map(Some),
            _ => Ok(None),
        }
    }

    /// The elements of another picture of the file. Fails for one that is drawn in itself.
    fn part(&mut self, shape: &PictureShape) -> Written<Vec<String>> {
        let name = shape.subject;
        if self.open_parts.iter().any(|open| open == name) {
            return Err(picture_refusal(shape.line));
        }
        let mut pictures = self.artwork.pictures.iter().rev();
        let picture = pictures.find(|picture| picture.name == name);
        let lines = picture.map_or(&[][..], |picture| &picture.lines);
        let mut lines: Vec<&str> = lines.iter().map(String::as_str).collect();
        // A picture drawn in another one leaves its size behind.
        if lines
            .first()
            .is_some_and(|line| PictureSize::read(line).is_some())
        {
            lines.remove(0);
        }
        self.open_parts.push(name.to_owned());
        let elements = self.elements(&picture_lines(&lines, &BTreeMap::new())?);
        self.open_parts.pop();
        elements
    }
}
