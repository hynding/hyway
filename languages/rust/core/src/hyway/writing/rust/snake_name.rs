/// A phrase as Rust names a value or a field: `list moves` as `list_moves`.
pub fn snake_name(phrase: &str) -> String {
    phrase.replace(' ', "_")
}
