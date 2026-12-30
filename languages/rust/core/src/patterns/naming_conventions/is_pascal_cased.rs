/// Whether `value` is one word in `PascalCase`: a capital, then letters and digits.
#[must_use]
pub fn is_pascal_cased(value: &str) -> bool {
    value.starts_with(|first: char| first.is_ascii_uppercase())
        && value.chars().all(|other| other.is_ascii_alphanumeric())
}
