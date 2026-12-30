use super::parsing_names;
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::steps::GameSteps;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayField};

/// How TypeScript reads an option from the text `value` a table holds it as. Fails for an option
/// that is no number, maybe nothing, no yes or no, no choice and no list of a choice's words.
pub fn option_read(steps: &GameSteps, option: &HywayField) -> Written {
    let type_name = option.type_name.as_str();
    if type_names::is_number(type_name) {
        return Ok("Number(value)".to_owned());
    }
    if type_name == type_names::YES_OR_NO {
        return Ok("value === \"true\"".to_owned());
    }
    if type_names::is_number(type_names::present(type_name)) {
        return Ok("value === \"none\" ? null : Number(value)".to_owned());
    }
    let item = steps.game.items.get(type_names::item(type_name));
    if item.is_none_or(|item| item.kind != CHOICE) {
        let name = &option.name;
        return Err(refusal(format!(
            "hyway cannot read the option \"{name}\" from a table yet"
        )));
    }
    Ok(parsing_names::read(&steps.form(type_name)?, "value"))
}
