use super::{formatted_field, Line, INDENT};

const CHOICE: &str = "|";
const EVENTS: &str = "!";
const WIDTH: usize = INDENT.len();

/// A choice word says what it means in any words, so one with no keys is kept.
fn formatted_word(word: Line) -> Line {
    if word.inner.is_empty() && !word.text.ends_with('}') {
        word
    } else {
        formatted_field(word, WIDTH)
    }
}

fn formatted_event(Line { text, inner }: Line) -> Line {
    let fields = inner.into_iter();
    Line {
        text,
        inner: fields
            .map(|field| formatted_field(field, WIDTH + WIDTH))
            .collect(),
    }
}

/// The fields, events or choice words of an item of `kind`, in the layout each one's length calls
/// for.
pub fn formatted_fields(lines: Vec<Line>, kind: &str) -> Vec<Line> {
    let lines = lines.into_iter();
    match kind {
        CHOICE => lines.map(formatted_word).collect(),
        EVENTS => lines.map(formatted_event).collect(),
        _ => lines.map(|line| formatted_field(line, WIDTH)).collect(),
    }
}
