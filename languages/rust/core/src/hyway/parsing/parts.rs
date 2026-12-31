use super::masked;

/// The parts of `text` between each `separator` outside parentheses.
pub fn parts<'t>(text: &'t str, separator: &str) -> Vec<&'t str> {
    let mut parts = Vec::new();
    let mut start = 0;
    for (place, _) in masked(text).match_indices(separator) {
        parts.push(&text[start..place]);
        start = place + separator.len();
    }
    parts.push(&text[start..]);
    parts
}
