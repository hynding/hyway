use super::EnginePlan;
use crate::hyway::type_names;
use crate::hyway::writing::item_kinds::{CHOICE, SHAPE};
use crate::hyway::writing::{refusal, Game, Written};
use crate::hyway::HywayItem;

/// The choices and shapes a value of the type is made of, inner ones first; `None` when no flat array
/// carries it: a text, or a shape that holds one.
pub fn carried_parts<'g>(game: &'g Game, type_name: &str) -> Option<Vec<&'g HywayItem>> {
    if type_names::is_number(type_name) || type_name == type_names::YES_OR_NO {
        return Some(Vec::new());
    }
    if type_names::is_optional(type_name) {
        return carried_parts(game, type_names::present(type_name));
    }
    if type_names::is_list(type_name) {
        return carried_parts(game, type_names::item(type_name));
    }
    let item = game.items.get(type_name)?;
    if item.kind == CHOICE {
        return Some(vec![item]);
    }
    if item.kind != SHAPE || item.fields.is_empty() {
        return None;
    }
    let mut parts = Vec::new();
    for field in &item.fields {
        parts.extend(carried_parts(game, &field.type_name)?);
    }
    parts.push(item);
    Some(parts)
}

/// The choices and shapes the engine's flat arrays carry, in the events it reports and in the values
/// it shows, each once and after the ones it is made of. Fails for an event with a value no flat
/// array carries.
pub fn carried_types<'g>(game: &'g Game, plan: &EnginePlan) -> Written<Vec<&'g HywayItem>> {
    let mut parts = Vec::new();
    for event in plan.reported.iter().flat_map(|events| &events.fields) {
        for carried in &event.fields {
            let type_name = &carried.type_name;
            let refused = || {
                let (event, carried) = (&event.name, &carried.name);
                refusal(format!(
                    "hyway cannot report \"{event}\" with \"{carried}\", a {type_name}, through an \
                     engine yet"
                ))
            };
            parts.extend(carried_parts(game, type_name).ok_or_else(refused)?);
        }
    }
    for shown in plan.flat_shown() {
        parts.extend(carried_parts(game, &shown.type_name).unwrap_or_default());
    }
    let mut types: Vec<&HywayItem> = Vec::new();
    for part in parts {
        if !types.iter().any(|other| other.phrase == part.phrase) {
            types.push(part);
        }
    }
    Ok(types)
}
