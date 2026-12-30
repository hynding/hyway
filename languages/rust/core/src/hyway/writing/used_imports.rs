use std::collections::BTreeSet;

use super::item_kinds::{CHOICE, SHAPE};
use super::Game;
use crate::hyway::HywayItem;

/// One wrapped export a written file uses.
#[derive(Debug, Clone)]
pub struct UsedImport {
    pub name: String,
    /// The module it comes from; "" for a type the language writes in its own words.
    pub module: String,
    /// The name the file calls it by.
    pub local: String,
    pub is_type: bool,
    /// The language's own words for a type, when that is how it is written.
    pub written_as: Option<String>,
}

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

/// Whether the code names `name` as the type of something, and not only to call what is in it
/// (`Name::new`).
fn is_type_in(code: &str, name: &str) -> bool {
    named_rests(code, name).any(|rest| !rest.starts_with("::"))
}

/// `uses` with each export once, however many wrappings name it. One that is both a type and named
/// by a call is brought in as a type, unless the `code` only calls what is in it.
fn distinct_uses(uses: Vec<UsedImport>, code: &str) -> Vec<UsedImport> {
    let (preferred, others): (Vec<_>, Vec<_>) = uses
        .into_iter()
        .partition(|used| used.is_type == is_type_in(code, &used.local));
    let mut seen = BTreeSet::new();
    let mut distinct = preferred;
    distinct.extend(others);
    distinct
        .retain(|used| seen.insert((used.name.clone(), used.module.clone(), used.local.clone())));
    distinct
}

/// An export the code calls by its own name and uses as a value.
fn value_import(name: &str, module: &str) -> UsedImport {
    UsedImport {
        name: name.to_owned(),
        module: module.to_owned(),
        local: name.to_owned(),
        is_type: false,
        written_as: None,
    }
}

/// What one wrapping gives a file to import: for a type, the type under the name the game calls it
/// by; for anything else, its export. Either way, also the export that tells two of its values
/// alike, which is taken from the same module, and what its call names beside it.
fn offered(game: &Game, item: &HywayItem, type_name: &dyn Fn(&str) -> String) -> Vec<UsedImport> {
    let Some(wrapped) = item.wraps.get(game.language.name()) else {
        return Vec::new();
    };
    let is_type = [CHOICE, SHAPE].contains(&item.kind.as_str());
    let mut own = value_import(&wrapped.name, &wrapped.module);
    // A type written in other words where it is used (`&mut impl Rng`) keeps its own name.
    if is_type && (wrapped.name.is_empty() || wrapped.written_as.is_none()) {
        own.local = type_name(&item.phrase);
    }
    own.is_type = is_type;
    own.written_as.clone_from(&wrapped.written_as);
    let equal_by = wrapped.equal_by.as_deref();
    let equality = equal_by.map(|name| value_import(name, &wrapped.module));
    let also = wrapped.also_imported.iter();
    std::iter::once(own)
        .chain(equality)
        .chain(also.map(|also| value_import(&also.name, &also.module)))
        .collect()
}

/// The wrapped exports the written `code` of a game names, in the order of their names: each
/// wrapping's export or type, and the export that tells two values of a type alike. `type_name`
/// gives the name the language's code calls a type by.
pub fn used_imports(
    game: &Game,
    code: &str,
    type_name: &dyn Fn(&str) -> String,
) -> Vec<UsedImport> {
    let uses = game
        .items
        .iter()
        .flat_map(|item| offered(game, item, type_name))
        .filter(|offered| is_named_in(code, &offered.local))
        .collect();
    let mut imports = distinct_uses(uses, code);
    imports.sort_by(|left, right| left.name.cmp(&right.name));
    imports
}
