use super::{amount, is_blank};
use crate::data_formats::json::number_text;
use crate::hyway::parsing::{plain_captures, Part};
use crate::hyway::writing::look::look_colour;
use Part::{Every, Is, Longest, Shortest};

/// The ways a run of colours goes, each with its tag and where it goes, in shares of the shape it
/// fills.
const RUNS: [(&str, &str, &str); 5] = [
    (
        "downwards",
        "linearGradient",
        "x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"",
    ),
    (
        "sideways",
        "linearGradient",
        "x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"",
    ),
    (
        "slantwise",
        "linearGradient",
        "x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"",
    ),
    (
        "outwards",
        "radialGradient",
        "cx=\"50%\" cy=\"50%\" r=\"50%\"",
    ),
    (
        "glossy",
        "radialGradient",
        "cx=\"38%\" cy=\"32%\" r=\"70%\"",
    ),
];

/// Whether a text is a colour the page fills in, or one said as a hue with how strong and how light
/// it is.
fn is_open_colour(text: &str) -> bool {
    let hue = text
        .strip_prefix("hsl(")
        .and_then(|rest| rest.strip_suffix(')'));
    is_blank(text) || hue.is_some_and(|hue| !hue.is_empty() && !hue.contains(['(', ')']))
}

fn colour(text: &str) -> Option<String> {
    if is_open_colour(text) {
        return Some(text.to_owned());
    }
    look_colour(&[], text)
}

/// The definition of colours that run into one another, spread evenly from the first to the last.
fn run_definition(text: &str, id: &str) -> Option<String> {
    let (way, said) = text.split_once(" from ")?;
    let (_, tag, ends) = RUNS.iter().find(|(known, ..)| *known == way)?;
    let through = plain_captures(
        &[Shortest, Is(" through "), Longest, Is(" to "), Longest],
        said,
    );
    let said = if let Some([first, middle, last]) = through {
        vec![("0", first), ("0.5", middle), ("1", last)]
    } else {
        let [first, last] = plain_captures(&[Shortest, Is(" to "), Longest], said)?;
        vec![("0", first), ("1", last)]
    };
    let stops = said.into_iter().map(|(offset, text)| {
        let colour = colour(text)?;
        Some(format!(
            "<stop offset=\"{offset}\" stop-color=\"{colour}\"/>"
        ))
    });
    let stops: String = stops.collect::<Option<_>>()?;
    Some(format!("<{tag} id=\"{id}\" {ends}>{stops}</{tag}>"))
}

/// The definition of slanted stripes of two colours, each as wide as `every` says.
fn stripes_definition(text: &str, id: &str) -> Option<String> {
    let pattern = [
        Is("striped "),
        Longest,
        Is(" and "),
        Longest,
        Is(" every "),
        Every(|c| c.is_ascii_digit() || c == '.'),
    ];
    let [one, other, width] = plain_captures(&pattern, text)?;
    let (one, other) = (colour(one)?, colour(other)?);
    let both = number_text(amount(width) * 2.0);
    let next = number_text(amount(width));
    let stripe = |start: &str, colour: &str| {
        format!("<rect x=\"{start}\" width=\"{width}\" height=\"{both}\" fill=\"{colour}\"/>")
    };
    let stripes = [stripe("0", &one), stripe(&next, &other)].concat();
    let size = format!("width=\"{both}\" height=\"{both}\" patternUnits=\"userSpaceOnUse\"");
    Some(format!(
        "<pattern id=\"{id}\" {size} patternTransform=\"rotate(45)\">{stripes}</pattern>"
    ))
}

/// What the shapes of one picture are painted with, each paint that needs one with a definition.
#[derive(Default)]
pub struct PicturePaints {
    /// What was said of each paint, and its definition, in the order they were first asked for.
    definitions: Vec<(String, String)>,
}

impl PicturePaints {
    /// What stands for a paint in an attribute, which has a definition from now on if it needs one;
    /// `None` for a text that is none.
    pub fn paint(&mut self, text: &str) -> Option<String> {
        if let Some(colour) = colour(text) {
            return Some(colour);
        }
        let known = self.definitions.iter().position(|(said, _)| said == text);
        let place = known.unwrap_or(self.definitions.len());
        let id = format!("paint-{}", place + 1);
        if known.is_none() {
            let definition = run_definition(text, &id).or_else(|| stripes_definition(text, &id))?;
            self.definitions.push((text.to_owned(), definition));
        }
        Some(format!("url(#{id})"))
    }

    /// The definitions of the paints asked for so far, in the order they were first asked for.
    pub fn definitions(&self) -> impl Iterator<Item = &str> {
        self.definitions
            .iter()
            .map(|(_, definition)| definition.as_str())
    }
}
