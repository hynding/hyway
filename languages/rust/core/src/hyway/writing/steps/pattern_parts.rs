use crate::hyway::writing::{refusal, Written};

/// The field names of a written pattern and what stands between them.
#[derive(Debug, PartialEq, Eq)]
pub struct PatternParts<'p> {
    pub names: Vec<&'p str>,
    pub separator: &'p str,
}

fn is_letter(character: char) -> bool {
    character.is_ascii_alphabetic()
}

/// The first name in `text`, which starts with a letter and goes on over letters and spaces, with
/// what comes before it and after it.
fn next_name(text: &str) -> Option<(&str, &str, &str)> {
    let start = text.find(is_letter)?;
    let named = &text[start..];
    let end = named.find(|character: char| !is_letter(character) && character != ' ');
    let (name, rest) = named.split_at(end.unwrap_or(named.len()));
    Some((&text[..start], name, rest))
}

/// `x,y` is `x` and `y` parted by a comma. Fails for a pattern whose fields are not all parted by
/// the same text, or that has only one.
pub fn pattern_parts(pattern: &str) -> Written<PatternParts<'_>> {
    let mut names = Vec::new();
    let mut separators = Vec::new();
    let mut left = pattern;
    while let Some((before, name, rest)) = next_name(left) {
        if !names.is_empty() {
            separators.push(before);
        }
        names.push(name);
        left = rest;
    }
    match separators.split_first() {
        Some((separator, others)) if others.iter().all(|other| other == separator) => {
            Ok(PatternParts { names, separator })
        }
        _ => Err(refusal(format!(
            "hyway cannot read values written \"{pattern}\" yet"
        ))),
    }
}
