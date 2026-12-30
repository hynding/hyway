//! The numbers in a picture's lines, which are kept as they are written until one is worked out.

/// Whether a text is a number as sizes have it: digits and a point.
pub fn is_amount(text: &str) -> bool {
    !text.is_empty() && text.chars().all(|c| c.is_ascii_digit() || c == '.')
}

/// Whether a text is a number as places and turns have it, which may be below zero.
pub fn is_place(text: &str) -> bool {
    is_amount(text.strip_prefix('-').unwrap_or(text))
}

/// Whether a text is one blank, such as `{side}`.
pub fn is_blank(text: &str) -> bool {
    let name = text
        .strip_prefix('{')
        .and_then(|rest| rest.strip_suffix('}'));
    name.is_some_and(|name| !name.is_empty() && !name.contains(['{', '}']))
}

/// The number a text is, which is none (`NaN`) for a blank.
pub fn amount(text: &str) -> f64 {
    text.parse().unwrap_or(f64::NAN)
}
