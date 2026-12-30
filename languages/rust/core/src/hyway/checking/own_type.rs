use crate::hyway::replaced_matches;

/// What the libraries call a type that may be any.
pub const ANY_TYPE: &str = "T";

/// How long the word for any type is that `code` starts with (`<item>`); `None` for no such word.
fn any_type_length(code: &str) -> Option<usize> {
    let (word, _) = code.strip_prefix('<')?.split_once('>')?;
    let is_worded = word.chars().all(|c| c.is_ascii_lowercase() || c == ' ');
    (is_worded && !word.is_empty()).then(|| word.len() + "<>".len())
}

/// A type in a wrapping's words for its language (`Option<&<item>>`) as the library writes it.
pub fn own_type(type_name: &str) -> String {
    replaced_matches(type_name, |_, rest| {
        Some((any_type_length(rest)?, ANY_TYPE.to_owned()))
    })
}
