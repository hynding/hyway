use super::masked;

/// One part of what a line may say. Every part but `Is` is captured. A part that may take more or
/// fewer characters starts with as many as its name says and gives way until the rest fits.
#[derive(Debug, Clone, Copy)]
pub enum Part<'a> {
    /// These very words.
    Is(&'a str),
    /// One of these, tried in order.
    OneOf(&'a [&'a str]),
    /// As few characters as the parts after it leave, at least one.
    Shortest,
    /// As many characters as the parts after it leave, at least one.
    Longest,
    /// `Shortest` with none of these characters.
    ShortestWithout(&'a str),
    /// `Longest` with none of these characters.
    LongestWithout(&'a str),
    /// `Longest` up to where the first of these texts starts.
    Before(&'a [&'a str]),
    /// `Longest` of characters this holds for.
    Every(fn(char) -> bool),
    /// What stands in quotes, which may be nothing.
    Quoted,
}

/// Where each of `text`'s leading characters ends, up to the first that `is_part` refuses. It is
/// asked of what is left of the text from that character on.
fn leading_ends(text: &str, is_part: impl Fn(&str) -> bool) -> Vec<usize> {
    text.char_indices()
        .take_while(|(start, _)| is_part(&text[*start..]))
        .map(|(start, character)| start + character.len_utf8())
        .collect()
}

fn reversed(mut ends: Vec<usize>) -> Vec<usize> {
    ends.reverse();
    ends
}

impl Part<'_> {
    /// The places in `text` where this part may end, in the order they are tried.
    fn ends(self, text: &str) -> Vec<usize> {
        let starts_without = |rest: &str, refused: &str| !rest.starts_with(|c| refused.contains(c));
        match self {
            Self::Is(words) => text
                .starts_with(words)
                .then_some(words.len())
                .into_iter()
                .collect(),
            Self::OneOf(choices) => choices
                .iter()
                .filter(|choice| text.starts_with(**choice))
                .map(|choice| choice.len())
                .collect(),
            Self::Shortest => leading_ends(text, |_| true),
            Self::Longest => reversed(leading_ends(text, |_| true)),
            Self::ShortestWithout(refused) => {
                leading_ends(text, |rest| starts_without(rest, refused))
            }
            Self::LongestWithout(refused) => {
                reversed(leading_ends(text, |rest| starts_without(rest, refused)))
            }
            Self::Before(stops) => reversed(leading_ends(text, |rest| {
                !stops.iter().any(|stop| rest.starts_with(stop))
            })),
            Self::Every(is_part) => reversed(leading_ends(text, |rest| rest.starts_with(is_part))),
            Self::Quoted => vec![text.find('"').unwrap_or(text.len())],
        }
    }
}

/// Where a capture starts and ends, as how much of the text is left there.
type Place = (usize, usize);

/// Whether `pattern` fits all of `text`, with the places of what its parts capture added to
/// `captured`.
fn is_fitting(pattern: &[Part], text: &str, captured: &mut Vec<Place>) -> bool {
    let Some((part, rest)) = pattern.split_first() else {
        return text.is_empty();
    };
    let count = captured.len();
    part.ends(text).into_iter().any(|end| {
        captured.truncate(count);
        if !matches!(part, Part::Is(_)) {
            captured.push((text.len(), text.len() - end));
        }
        is_fitting(rest, &text[end..], captured)
    })
}

/// What stands in `text` where the parts of `pattern` capture when they fit all of `read`, which is
/// as long as `text`; `None` when they do not.
fn captured_in<'t>(pattern: &[Part], read: &str, text: &'t str) -> Option<Vec<&'t str>> {
    let mut captured = Vec::new();
    is_fitting(pattern, read, &mut captured).then(|| {
        captured
            .into_iter()
            .map(|(start, end)| &text[text.len() - start..text.len() - end])
            .collect()
    })
}

/// The captures of a pattern by name: as many as it has parts other than `Is`.
fn named<const COUNT: usize>(captured: Vec<&str>) -> [&str; COUNT] {
    captured
        .try_into()
        .expect("the caller names every capture of its pattern")
}

/// What the parts of `pattern` capture when they fit all of `text`; `None` when they do not.
pub fn plain_captured_parts<'t>(pattern: &[Part], text: &'t str) -> Option<Vec<&'t str>> {
    captured_in(pattern, text, text)
}

/// `plain_captured_parts` for a caller that names each of them.
pub fn plain_captures<'t, const COUNT: usize>(
    pattern: &[Part],
    text: &'t str,
) -> Option<[&'t str; COUNT]> {
    plain_captured_parts(pattern, text).map(named)
}

/// `plain_captured_parts` for a text that may hold parentheses: what is in them is hidden from the
/// pattern, so that a word it looks for is not found in there, and is captured as it stands.
pub fn captured_parts<'t>(pattern: &[Part], text: &'t str) -> Option<Vec<&'t str>> {
    captured_in(pattern, &masked(text), text)
}

/// `captured_parts` for a caller that names each of them.
pub fn captures<'t, const COUNT: usize>(
    pattern: &[Part],
    text: &'t str,
) -> Option<[&'t str; COUNT]> {
    captured_parts(pattern, text).map(named)
}
