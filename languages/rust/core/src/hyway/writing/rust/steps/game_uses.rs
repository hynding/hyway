use std::collections::{BTreeMap, BTreeSet};

use crate::hyway::writing::constants::public_constant_names;
use crate::hyway::writing::steps::{game_type_names, is_mentioned, joined_words};
use crate::hyway::writing::used_imports::used_imports;
use crate::hyway::writing::Game;

/// One `use` line for `names` of a module, in the order rustfmt keeps them; no line for no names,
/// and no braces around one.
pub fn use_line(module: &str, names: impl IntoIterator<Item = String>) -> Option<String> {
    let names: BTreeSet<String> = names.into_iter().collect();
    let names: Vec<String> = names.into_iter().collect();
    match names.as_slice() {
        [] => None,
        [only] => Some(format!("use {module}::{only};")),
        _ => Some(format!("use {module}::{{{}}};", names.join(", "))),
    }
}

/// The `use` lines for the wrapped exports written `code` names: each one that is not a type, from
/// its own module.
pub fn export_uses(game: &Game, code: &str, type_name: &dyn Fn(&str) -> String) -> Vec<String> {
    let mut modules: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for used in used_imports(game, code, type_name) {
        if !used.is_type {
            modules.entry(used.module).or_default().push(used.name);
        }
    }
    let modules = modules.into_iter();
    modules
        .filter_map(|(module, names)| use_line(&module, names))
        .collect()
}

/// The `use` lines for what written test `code` names of the game and of the wrapped exports: the
/// game's types and constants from its crate (`game_<title>`), then the exports.
pub fn game_uses(game: &Game, code: &str, type_name: &dyn Fn(&str) -> String) -> Vec<String> {
    let own = format!("game_{}", joined_words(&game.file.title, '_'));
    let constants = public_constant_names(game).filter(|name| is_mentioned(code, name));
    let types = game_type_names(game, code, type_name).into_iter();
    let own = use_line(&own, types.chain(constants));
    own.into_iter()
        .chain(export_uses(game, code, type_name))
        .collect()
}
