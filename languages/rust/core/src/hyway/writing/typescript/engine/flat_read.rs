use super::{words_name, TypeNamer};
use crate::hyway::type_names;
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::Game;

/// TypeScript that reads a value of the type from the numbers of a flat array that come next. A shape
/// is read by its own function, a choice from the list of its words.
pub fn flat_read(game: &Game, type_name: &str, namer: TypeNamer) -> String {
    if type_names::is_optional(type_name) {
        let present = flat_read(game, type_names::present(type_name), namer);
        return format!("next() === 0 ? null : {present}");
    }
    if type_names::is_list(type_name) {
        let item = flat_read(game, type_names::item(type_name), namer);
        return format!("getCountedItems(next(), () => {item})");
    }
    if type_names::is_number(type_name) {
        return "next()".to_owned();
    }
    if type_name == type_names::YES_OR_NO {
        return "next() === 1".to_owned();
    }
    let item = game.items.get(type_name);
    if item.is_some_and(|item| item.kind == CHOICE) {
        return format!("getRequiredItem({}, next())", words_name(type_name));
    }
    format!("get{}(next)", namer(type_name))
}
