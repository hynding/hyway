//! How written code is searched for the names in it.

/// Whether the character may stand in a name.
pub fn is_word(character: char) -> bool {
    character.is_ascii_alphanumeric() || character == '_'
}

/// What comes after each place the code names `name` as a word of its own.
pub fn named_rests<'c>(code: &'c str, name: &'c str) -> impl Iterator<Item = &'c str> {
    let places = code
        .match_indices(name)
        .filter(move |_| !name.is_empty())
        .filter(|(start, _)| !code[..*start].ends_with(is_word));
    places
        .map(move |(start, _)| &code[start + name.len()..])
        .filter(|rest| !rest.starts_with(is_word))
}

/// Whether the code names `name` as a word of its own.
pub fn is_named_in(code: &str, name: &str) -> bool {
    named_rests(code, name).next().is_some()
}
