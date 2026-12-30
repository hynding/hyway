/// Whether a word starts at `next`: at a capital after a lowercase letter or a digit.
fn is_hump(previous: char, next: char) -> bool {
    (previous.is_ascii_lowercase() || previous.is_ascii_digit()) && next.is_ascii_uppercase()
}

fn is_separator(character: char) -> bool {
    character.is_whitespace() || character == '_' || character == '-'
}

/// `name`'s words, split at spaces, underscores, hyphens and camel humps, joined in `PascalCase`.
#[must_use]
pub fn pascal_case(name: &str) -> String {
    let mut previous = ' ';
    let mut joined = String::with_capacity(name.len());
    for character in name.chars() {
        if is_separator(previous) || is_hump(previous, character) {
            joined.extend(character.to_uppercase());
        } else if !is_separator(character) {
            joined.extend(character.to_lowercase());
        }
        previous = character;
    }
    joined.retain(|character| !is_separator(character));
    joined
}
