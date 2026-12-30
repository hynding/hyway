use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::{found, refusal, Game, Written};
use crate::hyway::{type_names, HywayField};

/// Whether a host can hand the value over: a number, maybe nothing, a yes or no, or a list of words.
fn is_taken(game: &Game, type_name: &str) -> bool {
    if type_name == type_names::YES_OR_NO || type_names::is_number(type_names::present(type_name)) {
        return true;
    }
    let item = game.items.get(type_names::item(type_name));
    type_names::is_list(type_name) && item.is_some_and(|item| item.kind == CHOICE)
}

/// One option a host sets, by its name. Fails when the game has no such option, and for a type a
/// flat API cannot take yet.
pub fn engine_option<'g>(game: &'g Game, name: &str) -> Written<&'g HywayField> {
    let mut options = game.options.fields.iter();
    let option = found(options.find(|field| field.name == name), || {
        format!("the option \"{name}\"")
    })?;
    if is_taken(game, &option.type_name) {
        return Ok(option);
    }
    let type_name = &option.type_name;
    Err(refusal(format!(
        "hyway cannot take the option \"{name}\", a {type_name}, through an engine yet"
    )))
}
