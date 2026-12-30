use super::own_type::ANY_TYPE;
use super::top_level_parts;
use crate::hyway::named_words::is_word;
use crate::hyway::replaced_word;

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
