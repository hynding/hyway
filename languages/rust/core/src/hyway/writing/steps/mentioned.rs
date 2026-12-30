use crate::hyway::writing::used_imports::is_word;

/// Whether written `code` reads the variable or function called `name`: the name as a whole word
/// that is not a member of something (`world.name`, `Event::Name`) nor a key (`name: value`). A
/// path that starts with it (`Name::new`) reads it.
pub fn is_mentioned(code: &str, name: &str) -> bool {
    !name.is_empty()
        && code.match_indices(name).any(|(start, _)| {
            let (before, rest) = (&code[..start], &code[start + name.len()..]);
            let is_member = before.ends_with('.') || before.ends_with("::");
            let is_key = rest.starts_with(':') && !rest.starts_with("::");
            !before.ends_with(is_word) && !rest.starts_with(is_word) && !is_member && !is_key
        })
}
