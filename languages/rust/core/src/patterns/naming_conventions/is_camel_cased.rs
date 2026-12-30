/// Whether `value` is one word in `camelCase`: a lowercase letter, then letters and digits.
#[must_use]
pub fn is_camel_cased(value: &str) -> bool {
    value.starts_with(|first: char| first.is_ascii_lowercase())
        && value.chars().all(|other| other.is_ascii_alphanumeric())
}
