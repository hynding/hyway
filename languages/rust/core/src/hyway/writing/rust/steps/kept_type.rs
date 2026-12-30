use crate::hyway::writing::rust::LANGUAGE;
use crate::hyway::writing::steps::KeptName;
use crate::hyway::writing::Game;

/// How Rust's world keeps a name of the steps.
#[derive(Debug, PartialEq, Eq)]
pub struct KeptType {
    /// The type it is stored as.
    pub name: String,
    /// Whether a step borrows it to change it.
    pub is_changed: bool,
}

/// A type Rust writes in other words where it is used (a trait, `&mut impl Rng`) is stored as the
/// export that made the value (`SeededRng`); any other as `type_name` names it.
pub fn kept_type(game: &Game, kept: &KeptName, type_name: &dyn Fn(&str) -> String) -> KeptType {
    let wrapped = |phrase: &str| game.items.get(phrase)?.wraps.get(LANGUAGE);
    let written_as = wrapped(&kept.type_name).and_then(|wrapped| wrapped.written_as.as_ref());
    match written_as.zip(wrapped(&kept.phrase)) {
        Some((written_as, made)) => KeptType {
            name: made.name.clone(),
            is_changed: written_as.starts_with("&mut"),
        },
        None => KeptType {
            name: type_name(&kept.type_name),
            is_changed: false,
        },
    }
}
