/// Where `text` first holds `words` at the start of a word (`any _` but not `many _`).
pub fn word_start(text: &str, words: &str) -> Option<usize> {
    text.match_indices(words)
        .map(|(start, _)| start)
        .find(|start| !text[..*start].ends_with(|c: char| c.is_ascii_alphanumeric() || c == '_'))
}
