use super::pascal_case;

/// `name`'s words, split at spaces, underscores, hyphens and camel humps, joined in `camelCase`.
#[must_use]
pub fn camel_case(name: &str) -> String {
    let pascal_cased = pascal_case(name);
    let mut characters = pascal_cased.chars();
    characters.next().map_or_else(String::new, |first| {
        first.to_lowercase().chain(characters).collect()
    })
}
