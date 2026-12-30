use super::{is_camel_cased, is_hyphenated, is_pascal_cased, is_upper_cased};

/// The name in lowercase, with a hyphen before each capital that `is_start` takes as a word's
/// start, by the character before it.
fn parted_at_capitals(name: &str, is_start: impl Fn(char) -> bool) -> String {
    let mut parted = String::with_capacity(name.len());
    let mut previous = None;
    for character in name.chars() {
        if character.is_ascii_uppercase() && previous.is_some_and(&is_start) {
            parted.push('-');
        }
        parted.push(character.to_ascii_lowercase());
        previous = Some(character);
    }
    parted
}

/// The words of `name` in lowercase, joined by hyphens.
#[must_use]
pub fn hyphenated_case(name: &str) -> String {
    if is_hyphenated(name) {
        return name.to_owned();
    }
    if is_camel_cased(name) {
        return parted_at_capitals(name, |previous| previous.is_ascii_lowercase());
    }
    if is_pascal_cased(name) {
        return parted_at_capitals(name, |_| true);
    }
    if is_upper_cased(name) {
        return name.to_ascii_lowercase().replace('_', "-");
    }
    let words: Vec<_> = name.split_whitespace().collect();
    let mut joined = words.join("-").to_ascii_lowercase();
    joined.retain(|character| character == '-' || character.is_ascii_alphanumeric());
    joined
}
