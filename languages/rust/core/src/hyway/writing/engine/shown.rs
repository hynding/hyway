use super::carried_types::carried_parts;
use crate::hyway::parsing::parsed_expression;
use crate::hyway::writing::item_kinds::{CHOICE, FUNCTION};
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::type_of::type_of;
use crate::hyway::writing::{refusal, Game, Written};
use crate::hyway::{type_names, HywayEngineName, HywayExpression, HywayField};

/// How a value that is asked for crosses a flat API.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShownKind {
    /// As it is: a number, or a yes or no.
    Plain,
    /// As it is, and it may be nothing.
    OptionalPlain,
    /// As its word: a choice.
    Choice,
    /// As its word, and it may be nothing.
    OptionalChoice,
    /// As one array of numbers read back one after another, however deep it is.
    Flat,
}

/// One value an engine gives a host: one it shows in every snapshot, or one it works out when asked.
/// A snapshot is one flat array for all it shows.
#[derive(Debug, Clone)]
pub struct Shown {
    pub name: String,
    /// What it stands for: a field of the state or the options, a field of one of those, or a
    /// function of the game.
    pub source: HywayExpression,
    pub type_name: String,
    pub kind: ShownKind,
    /// The lines that describe it: what its field is about, or a function's description.
    pub about: Vec<String>,
}

/// The fields of the state, then those of the options.
fn own_fields(game: &Game) -> impl Iterator<Item = &HywayField> {
    game.state.fields.iter().chain(&game.options.fields)
}

/// What the field the expression reads is about: one of the state or the options, or of a value one
/// holds.
fn about_field(game: &Game, source: &HywayExpression) -> Written<Option<String>> {
    let field = match source {
        HywayExpression::Name(name) => own_fields(game).find(|field| field.name == *name),
        HywayExpression::Call(call) => {
            let Some(owner) = call.inputs.first() else {
                return Ok(None);
            };
            let type_name = type_of(&Scope::of_game(game), owner)?;
            let fields = game.items.get(&type_name).map(|item| item.fields.iter());
            fields.and_then(|mut fields| fields.find(|field| field.name == call.phrase))
        }
        _ => None,
    };
    Ok(field.and_then(|field| field.keys.get("about").cloned()))
}

/// How a value of the type crosses alone; `None` for one no flat API can carry yet.
fn shown_kind(game: &Game, type_name: &str) -> Option<ShownKind> {
    let present = type_names::present(type_name);
    let is_optional = type_names::is_optional(type_name);
    let item = game.items.get(present);
    if type_names::is_number(present) || present == type_names::YES_OR_NO {
        return Some(if is_optional {
            ShownKind::OptionalPlain
        } else {
            ShownKind::Plain
        });
    }
    if item.is_some_and(|item| item.kind == CHOICE) {
        return Some(if is_optional {
            ShownKind::OptionalChoice
        } else {
            ShownKind::Choice
        });
    }
    carried_parts(game, type_name).map(|_| ShownKind::Flat)
}

/// One value an engine gives, worked out from its line: a field of the state, else of the options,
/// else a function of the game, or a field of one. Fails when the game has no such field or function,
/// and for a type a flat API cannot carry yet.
pub fn shown(game: &Game, line: &HywayEngineName) -> Written<Shown> {
    let HywayEngineName { name, source: text } = line;
    let missing = || {
        refusal(format!(
            "hyway cannot find \"{text}\" for the engine to show"
        ))
    };
    let source = parsed_expression(text);
    let is_field = own_fields(game).any(|field| field.name == *text);
    let item = game.items.get(text).filter(|_| !is_field);
    if item.is_some_and(|item| item.kind != FUNCTION) {
        return Err(missing());
    }
    let type_name = type_of(&Scope::of_game(game), &source)?;
    if type_name.is_empty() {
        return Err(missing());
    }
    let about = match item {
        Some(item) => item.description.clone(),
        None => about_field(game, &source)?.into_iter().collect(),
    };
    let kind = shown_kind(game, &type_name).ok_or_else(|| {
        refusal(format!(
            "hyway cannot show \"{name}\", a {type_name}, through an engine yet"
        ))
    })?;
    Ok(Shown {
        name: name.clone(),
        source,
        type_name,
        kind,
        about,
    })
}
