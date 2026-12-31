use super::masked;

/// The two sides of `text` around the first `words` outside parentheses; `None` when it has none.
pub fn sides<'t>(text: &'t str, words: &str) -> Option<(&'t str, &'t str)> {
    let place = masked(text).find(words)?;
    Some((&text[..place], &text[place + words.len()..]))
}
