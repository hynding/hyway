use super::own_type::ANY_TYPE;
use super::{replaced_matches, top_level_parts};
use crate::hyway::named_words::is_word;

/// `code` with the word `name` replaced wherever it stands as one.
pub fn replaced_word(code: &str, name: &str, replacement: &str) -> String {
    replaced_matches(code, |before, rest| {
        let after = rest.strip_prefix(name)?;
        let is_whole = !before.ends_with(is_word) && !after.starts_with(is_word);
        is_whole.then(|| (name.len(), replacement.to_owned()))
    })
}

/// `code` with each of the type `parameters` of its function (`Node, Step`) called `T`, whatever is
/// asked of it (`Key: Eq + Hash`, `Key extends object`).
pub fn with_any_type(code: &str, parameters: &str) -> String {
    let mut written = code.to_owned();
    for parameter in top_level_parts(parameters, ",") {
        let name = parameter.split(|c| !is_word(c)).next().unwrap_or("");
        if !name.is_empty() {
            written = replaced_word(&written, name, ANY_TYPE);
        }
    }
    written
}
