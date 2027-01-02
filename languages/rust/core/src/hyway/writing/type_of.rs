use super::bound_types::bound_types;
use super::event_word::{event_field, event_word};
use super::item_kinds::provided_type;
use super::reference::{field_type, reference};
use super::scope::Scope;
use super::singular::singular;
use super::Written;
use crate::hyway::parsing::number_type;
use crate::hyway::{type_names, HywayCall, HywayExpression, HywayMathOperator};
use HywayExpression as E;

/// One of two values: both types agree, one is nothing and the whole may be nothing, or one may have
/// a fraction and so may the whole.
fn either_type(chosen: String, otherwise: &str) -> String {
    if chosen == type_names::NOTHING {
        type_names::optional(otherwise)
    } else if otherwise == type_names::NOTHING {
        type_names::optional(&chosen)
    } else if type_names::is_number(&chosen) && otherwise == type_names::NUMBER {
        otherwise.to_owned()
    } else {
        chosen
    }
}

/// A word's type, a name's in scope, or what one of the game's items that takes no input provides.
fn name_type(scope: &Scope, name: &str) -> String {
    match name {
        "yes" | "no" => type_names::YES_OR_NO.to_owned(),
        type_names::NOTHING => type_names::NOTHING.to_owned(),
        _ => reference(scope, name).map_or_else(
            || {
                let item = scope.game.items.get(name);
                item.map_or("", provided_type).to_owned()
            },
            |reference| reference.type_name,
        ),
    }
}

/// The type of a list's item or of its length; `None` for any other phrase. A list that may be
/// nothing gives an item or a length that may be nothing.
fn list_part_type(phrase: &str, list: &str) -> Option<String> {
    let type_name = match phrase {
        "first" | "last" => type_names::item(type_names::present(list)),
        "length" => type_names::COUNT,
        _ => return None,
    };
    Some(if type_names::is_optional(list) {
        type_names::optional(type_name)
    } else {
        type_name.to_owned()
    })
}

/// An item of a list has the type of the list's items and a field of a value the field's type; any
/// other call, what its item provides.
fn call_type(scope: &Scope, call: &HywayCall) -> Written {
    if let [value] = call.inputs.as_slice() {
        let owner = type_of(scope, value)?;
        let part = list_part_type(&call.phrase, &owner)
            .or_else(|| field_type(scope, &owner, &call.phrase).map(ToOwned::to_owned));
        if let Some(part) = part {
            return Ok(part);
        }
    }
    match scope.game.items.get(&call.phrase) {
        Some(item) => Ok(bound_types(scope, item, (&call.inputs, &call.rules))?.provides),
        None => Ok(String::new()),
    }
}

/// Two numbers worked into one: a number when either is one or they are divided, a count when two
/// counts are added, multiplied or divided down, and an integer otherwise.
fn math_type(operator: HywayMathOperator, left: &str, right: &str) -> &'static str {
    let is_number = [left, right].contains(&type_names::NUMBER);
    if is_number || operator == HywayMathOperator::Over {
        type_names::NUMBER
    } else if operator != HywayMathOperator::Minus
        && left == type_names::COUNT
        && right == type_names::COUNT
    {
        type_names::COUNT
    } else {
        type_names::INTEGER
    }
}

/// The type of what one of the events of a list, itself of the type `list`, carries. Fails when the
/// list's items are no events with such a word that carries such a field.
pub fn carried_type(scope: &Scope, list: &str, (field, event): (&str, &str)) -> Written {
    let word = event_word(scope.game.items.get(type_names::item(list)), event)?;
    Ok(event_field(word, field)?.type_name.clone())
}

/// The type of an expression that reads a list.
fn list_form_type(scope: &Scope, expression: &HywayExpression, list: &HywayExpression) -> Written {
    let list_type = type_of(scope, list)?;
    Ok(match expression {
        E::Each { name, value, .. } => {
            let item = (name.clone(), type_names::item(&list_type).to_owned());
            type_names::list(&scope.with_locals(&[item], || type_of(scope, value))?)
        }
        E::Carried { field, event, .. } => {
            type_names::list(&carried_type(scope, &list_type, (field, event))?)
        }
        E::Found { event, .. } => {
            let events = type_names::item(&list_type);
            event_word(scope.game.items.get(events), event)?;
            let found = type_names::event(events, event);
            type_names::optional(&found)
        }
        _ => list_type,
    })
}

/// The type of a number worked out from others.
fn worked_type(scope: &Scope, expression: &HywayExpression) -> Written {
    let worked = match expression {
        E::Math {
            operator,
            left,
            right,
        } => math_type(*operator, &type_of(scope, left)?, &type_of(scope, right)?),
        E::Negate(value) if type_of(scope, value)? == type_names::NUMBER => type_names::NUMBER,
        _ => type_names::INTEGER,
    };
    Ok(worked.to_owned())
}

/// The type of an expression; "" for a word or a phrase whose type the scope does not say.
pub fn type_of(scope: &Scope, expression: &HywayExpression) -> Written {
    match expression {
        E::Name(name) => Ok(name_type(scope, name)),
        E::Number(text) => Ok(number_type(text).to_owned()),
        E::Is { .. }
        | E::Compare { .. }
        | E::Not(_)
        | E::Or(_)
        | E::And(_)
        | E::Has { .. }
        | E::Search { .. } => Ok(type_names::YES_OR_NO.to_owned()),
        E::Call(call) => call_type(scope, call),
        E::Choose {
            chosen: one,
            otherwise: other,
            ..
        }
        | E::Pick {
            left: one,
            right: other,
            ..
        } => Ok(either_type(type_of(scope, one)?, &type_of(scope, other)?)),
        E::Math { .. } | E::Negate(_) | E::Nearest(_) => worked_type(scope, expression),
        E::Followed { rest: value, .. } | E::With { value, .. } => type_of(scope, value),
        E::Range { .. } => Ok(type_names::list(type_names::COUNT)),
        E::Playing { .. } => Ok(type_names::COUNT.to_owned()),
        E::Each { list, .. }
        | E::Carried { list, .. }
        | E::Found { list, .. }
        | E::Those { list, .. }
        | E::Without { list, .. } => list_form_type(scope, expression, list),
        E::Make { type_name, .. } => Ok(type_name.clone()),
        E::Places { .. } | E::Text(_) => Ok(type_names::TEXT.to_owned()),
        E::None(plural) => Ok(singular(&scope.game.items, plural)
            .map_or_else(String::new, |item| type_names::list(&item))),
    }
}

/// Whether what is followed by a list is a list of the same type, and not one item of it.
pub fn is_joining_lists(
    scope: &Scope,
    first: &HywayExpression,
    rest: &HywayExpression,
) -> Written<bool> {
    let type_name = type_of(scope, first)?;
    Ok(type_names::is_list(&type_name) && type_name == type_of(scope, rest)?)
}
