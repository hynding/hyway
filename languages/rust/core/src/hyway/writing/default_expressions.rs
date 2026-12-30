use super::{refusal, Written};
use crate::hyway::parsing::parsed_expression;
use crate::hyway::{type_names, HywayExpression, HywayField};

/// The value an option has unless a caller says otherwise: the items of a list, and one expression
/// for any other type. Fails for an option with no default.
pub fn default_expressions(option: &HywayField) -> Written<Vec<HywayExpression>> {
    let HywayField {
        name,
        type_name,
        keys,
        ..
    } = option;
    let value = keys.get("default").ok_or_else(|| {
        refusal(format!(
            "hyway cannot write the option \"{name}\": it has no default"
        ))
    })?;
    Ok(if type_names::is_list(type_name) {
        value.split(", ").map(parsed_expression).collect()
    } else {
        vec![parsed_expression(value)]
    })
}
