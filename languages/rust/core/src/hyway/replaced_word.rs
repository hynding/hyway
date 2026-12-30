use super::named_words::is_word;
use super::replaced_matches;

/// `code` with the word `name` replaced wherever it stands as one.
pub fn replaced_word(code: &str, name: &str, replacement: &str) -> String {
    replaced_matches(code, |before, rest| {
        let after = rest.strip_prefix(name)?;
        let is_whole = !before.ends_with(is_word) && !after.starts_with(is_word);
        is_whole.then(|| (name.len(), replacement.to_owned()))
    })
}
