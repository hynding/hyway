/// Whether `value` is in `UPPER_CASE`: capitals, digits and underscores, from a capital to a capital
/// or a digit.
#[must_use]
pub fn is_upper_cased(value: &str) -> bool {
    let is_upper = |other: char| other.is_ascii_uppercase() || other.is_ascii_digit();
    value.len() > 1
        && value.starts_with(|first: char| first.is_ascii_uppercase())
        && value.ends_with(is_upper)
        && value.chars().all(|other| other == '_' || is_upper(other))
}
