use std::collections::BTreeSet;

use super::is_mentioned;
use crate::hyway::writing::item_kinds::{CHOICE, EVENTS, OPTIONS, SHAPE, STATE};
use crate::hyway::writing::used_imports::used_imports;
use crate::hyway::writing::Game;

/// The kinds of the types a game file defines.
const TYPE_KINDS: [&str; 5] = [CHOICE, OPTIONS, STATE, EVENTS, SHAPE];

/// The types of the game's own module that written `code` names, in the order of their names: the
/// types its game file defines and the wrapped types it hands on. `type_name` gives the name the
/// language's code calls a type by.
pub fn game_type_names(
    game: &Game,
    code: &str,
    type_name: &dyn Fn(&str) -> String,
) -> BTreeSet<String> {
    let items = game.file.items.iter();
    let defined = items
        .filter(|item| TYPE_KINDS.contains(&item.kind.as_str()))
        .map(|item| type_name(&item.phrase));
    let handed_on = used_imports(game, code, type_name)
        .into_iter()
        .filter(|used| used.is_type)
        .map(|used| used.local);
    defined
        .chain(handed_on)
        .filter(|name| is_mentioned(code, name))
        .collect()
}
