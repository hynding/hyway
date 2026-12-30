use super::{is_opaque_type, LANGUAGE};
use crate::hyway::writing::item_kinds::{EVENTS, OPTIONS, SHAPE, STATE};
use crate::hyway::writing::Game;
use crate::hyway::{type_names, HywayField, HywayItem};

/// The kinds whose fields a type holds when it has a field of that kind.
const SHAPE_KINDS: [&str; 4] = [OPTIONS, STATE, EVENTS, SHAPE];
/// Rust's own types that cannot be copied bit by bit: a list, a deque, a text.
const OWNING: [&str; 3] = ["Vec", "VecDeque", "String"];
/// Rust's numbers with a fraction, which are not equal to themselves when they are not a number.
const FRACTIONS: [&str; 2] = ["f32", "f64"];

fn bare_type(type_name: &str) -> &str {
    type_names::item(type_names::present(type_name))
}

/// The words of the type a field says Rust keeps it in.
fn own_words(field: &HywayField) -> impl Iterator<Item = &str> {
    let own = field.keys.get(LANGUAGE).map_or("", String::as_str);
    own.split(|character: char| !character.is_ascii_alphanumeric() && character != '_')
}

/// Whether every value the item holds fits, through the shapes it holds; one nobody can look into
/// does not.
fn is_every_part(game: &Game, item: &HywayItem, is_fitting: fn(&HywayField) -> bool) -> bool {
    if is_opaque_type(item) {
        return false;
    }
    let is_part = |field: &HywayField| {
        let held = game.items.get(bare_type(&field.type_name));
        let shape = held.filter(|held| SHAPE_KINDS.contains(&held.kind.as_str()));
        is_fitting(field) && shape.is_none_or(|shape| is_every_part(game, shape, is_fitting))
    };
    if item.kind == EVENTS {
        item.fields
            .iter()
            .flat_map(|event| &event.fields)
            .all(is_part)
    } else {
        item.fields.iter().all(is_part)
    }
}

fn is_copied(field: &HywayField) -> bool {
    let is_owning = own_words(field)
        .next()
        .is_some_and(|word| OWNING.contains(&word));
    !type_names::is_list(type_names::present(&field.type_name))
        && bare_type(&field.type_name) != type_names::TEXT
        && !is_owning
}

fn is_always_equal(field: &HywayField) -> bool {
    bare_type(&field.type_name) != type_names::NUMBER
        && !own_words(field).any(|word| FRACTIONS.contains(&word))
}

/// The traits Rust derives for a type the game defines: `Clone`, `Debug` and `PartialEq` always,
/// `Copy` when it holds no list or text, and `Eq` when it holds no number with a fraction. A
/// wrapped type is judged by the fields its wrapping lists, and one that lists none is taken to be
/// neither.
pub fn derives(game: &Game, item: &HywayItem) -> Vec<&'static str> {
    let mut traits = vec!["Clone"];
    if is_every_part(game, item, is_copied) {
        traits.push("Copy");
    }
    traits.extend(["Debug", "PartialEq"]);
    if is_every_part(game, item, is_always_equal) {
        traits.push("Eq");
    }
    traits
}
