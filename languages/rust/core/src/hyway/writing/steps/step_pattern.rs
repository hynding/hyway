/// One part of a cucumber expression.
#[derive(Debug)]
enum PatternPart {
    /// One of these texts: the words to choose from in `is/are`, or a text that may be left out.
    OneOf(Vec<String>),
    /// `{int}`
    Whole,
    /// `{float}`
    Number,
    /// `{string}`
    Text,
}

/// The sentences that a cucumber expression fits, from their start to their end.
#[derive(Debug)]
pub struct StepPattern(Vec<PatternPart>);

const PARAMETERS: [&str; 3] = ["{int}", "{float}", "{string}"];

fn is_plain(character: char) -> bool {
    !character.is_whitespace() && !"(){}/".contains(character)
}

/// The words to choose from that `text` starts with (`is/are`), and how long they are.
fn leading_choice(text: &str) -> Option<(PatternPart, usize)> {
    let end = text.find(|character| !is_plain(character) && character != '/');
    let said = &text[..end.unwrap_or(text.len())];
    let words: Vec<String> = said.split('/').map(str::to_owned).collect();
    let is_choice = words.len() > 1 && words.iter().all(|word| !word.is_empty());
    is_choice.then_some((PatternPart::OneOf(words), said.len()))
}

/// The text that may be left out that `text` starts with (`(s)`), and how long it is.
fn leading_optional(text: &str) -> Option<(PatternPart, usize)> {
    let (optional, _) = text.strip_prefix('(')?.split_once(')')?;
    let words = vec![optional.to_owned(), String::new()];
    let is_said = !optional.is_empty() && !optional.contains('(');
    is_said.then_some((PatternPart::OneOf(words), optional.len() + "()".len()))
}

fn leading_parameter(text: &str) -> Option<(PatternPart, usize)> {
    let name = PARAMETERS.iter().find(|name| text.starts_with(**name))?;
    let part = match *name {
        "{int}" => PatternPart::Whole,
        "{float}" => PatternPart::Number,
        _ => PatternPart::Text,
    };
    Some((part, name.len()))
}

/// The word or the character that `text` starts with, as it is.
fn leading_words(text: &str) -> (PatternPart, usize) {
    let word = text.find(|character| !is_plain(character));
    let first = text.chars().next().map_or(0, char::len_utf8);
    let length = word.unwrap_or(text.len()).max(first);
    (PatternPart::OneOf(vec![text[..length].to_owned()]), length)
}

/// Whether `text` is all of a number that may have a part and a power, and ends in a digit.
fn is_number(text: &str) -> bool {
    text.ends_with(|character: char| character.is_ascii_digit()) && text.parse::<f64>().is_ok()
}

fn is_whole(text: &str) -> bool {
    let digits = text.strip_prefix('-').unwrap_or(text);
    !digits.is_empty() && digits.chars().all(|character| character.is_ascii_digit())
}

/// The lengths of the starts of `text` that `is_fit` holds for, among those of its `characters`.
fn fitting_lengths(text: &str, characters: &str, is_fit: fn(&str) -> bool) -> Vec<usize> {
    let end = text.find(|character| !characters.contains(character));
    let lengths = (1..=end.unwrap_or(text.len())).rev();
    lengths.filter(|length| is_fit(&text[..*length])).collect()
}

/// How long the text in quotes is that `text` starts with; a `\` keeps what follows it in the text.
fn quoted_length(text: &str) -> Option<usize> {
    let quote = text.chars().next().filter(|first| "\"'".contains(*first))?;
    let mut is_escaped = false;
    for (place, character) in text.char_indices().skip(1) {
        if is_escaped {
            is_escaped = false;
        } else if character == quote {
            return Some(place + quote.len_utf8());
        } else {
            is_escaped = character == '\\';
        }
    }
    None
}

impl PatternPart {
    /// How much of the start of `text` this part may take.
    fn lengths(&self, text: &str) -> Vec<usize> {
        match self {
            Self::OneOf(words) => {
                let words = words.iter().filter(|word| text.starts_with(word.as_str()));
                words.map(String::len).collect()
            }
            Self::Whole => fitting_lengths(text, "-0123456789", is_whole),
            Self::Number => fitting_lengths(text, "+-.eE0123456789", is_number),
            Self::Text => quoted_length(text).into_iter().collect(),
        }
    }
}

fn is_fitting(parts: &[PatternPart], text: &str) -> bool {
    let Some((part, rest)) = parts.split_first() else {
        return text.is_empty();
    };
    let lengths = part.lengths(text).into_iter();
    lengths
        .into_iter()
        .any(|length| is_fitting(rest, &text[length..]))
}

impl StepPattern {
    /// The pattern of a cucumber expression.
    pub fn read(expression: &str) -> Self {
        let mut parts = Vec::new();
        let mut left = expression;
        while !left.is_empty() {
            let (part, length) = leading_parameter(left)
                .or_else(|| leading_optional(left))
                .or_else(|| leading_choice(left))
                .unwrap_or_else(|| leading_words(left));
            parts.push(part);
            left = &left[length..];
        }
        Self(parts)
    }

    /// Whether the expression fits all of `sentence`.
    pub fn is_fitting(&self, sentence: &str) -> bool {
        is_fitting(&self.0, sentence)
    }
}
