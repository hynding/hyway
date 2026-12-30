/// Whether `value` is two or more lowercase words joined by hyphens.
#[must_use]
pub fn is_hyphenated(value: &str) -> bool {
    let is_word =
        |word: &str| !word.is_empty() && word.chars().all(|letter| letter.is_ascii_lowercase());
    value.contains('-') && value.split('-').all(is_word)
}
