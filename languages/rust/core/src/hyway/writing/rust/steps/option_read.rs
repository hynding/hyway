use super::parsing_names::{reader, splitter};
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::steps::GameSteps;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayField};

/// How Rust reads an option from the text `value` a table holds it as. Fails for an option that is
/// no number, maybe nothing, no yes or no, no choice and no list of a choice's words.
pub fn option_read(steps: &GameSteps, option: &HywayField) -> Written {
    let (name, type_name) = (&option.name, option.type_name.as_str());
    if type_names::is_number(type_name) {
        return Ok(format!("value.parse().expect(\"{name}\")"));
    }
    if type_name == type_names::YES_OR_NO {
        return Ok("value == \"true\"".to_owned());
    }
    if type_names::is_number(type_names::present(type_name)) {
        return Ok(format!(
            "(value != \"none\").then(|| value.parse().expect(\"{name}\"))"
        ));
    }
    let item = steps.game.items.get(type_names::item(type_name));
    if item.is_none_or(|item| item.kind != CHOICE) {
        return Err(refusal(format!(
            "hyway cannot read the option \"{name}\" from a table yet"
        )));
    }
    let form = steps.form(type_name)?;
    let reader = reader(&form.base);
    Ok(if form.is_list {
        let splitter = splitter(form.separator);
        format!("value.split({splitter}).map({reader}).collect()")
    } else {
        format!("{reader}(value)")
    })
}
