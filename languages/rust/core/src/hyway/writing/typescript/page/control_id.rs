use crate::patterns::naming_conventions::hyphenated_case;

/// The id of the element a page names by a label: `← Left pen` is `left-pen`.
pub fn control_id(label: &str) -> String {
    let is_kept = |c: &char| c.is_ascii_alphanumeric() || *c == ' ';
    let words: String = label.chars().filter(is_kept).collect();
    hyphenated_case(words.trim())
}
