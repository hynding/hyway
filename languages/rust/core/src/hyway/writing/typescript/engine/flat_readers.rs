use super::{flat_read, words_name, TypeNamer};
use crate::hyway::writing::engine::{carried_types, EnginePlan};
use crate::hyway::writing::item_kinds::CHOICE;
use crate::hyway::writing::{Game, Written};
use crate::hyway::HywayItem;
use crate::patterns::naming_conventions::camel_case;

const NEXT_BLOCK: &str = "/** Gives a flat array's numbers one after another. */
type Next = () => number;";

const VALUE_BLOCK: &str = "/** The value `read` makes of a flat array's numbers. */
const getFlatValue = <Value>(flat: Float64Array, read: (next: Next) => Value): Value => {
let index = 0;
return read(() => {
index += 1;
return getRequiredItem(flat, index - 1);
});
};";

/// What reads a choice (its words in order) or a shape (its fields in order).
fn type_reader(game: &Game, item: &HywayItem, namer: TypeNamer) -> String {
    let type_name = namer(&item.phrase);
    if item.kind == CHOICE {
        let words = item.fields.iter();
        let words = words.map(|word| format!("\"{}\"", camel_case(&word.name)));
        let words = words.collect::<Vec<_>>().join(", ");
        let name = words_name(&item.phrase);
        return format!("const {name}: readonly {type_name}[] = [{words}];");
    }
    let members = item.fields.iter().map(|field| {
        let read = flat_read(game, &field.type_name, namer);
        format!("{}: {read}", camel_case(&field.name))
    });
    let members = members.collect::<Vec<_>>().join(", ");
    format!("const get{type_name} = (next: Next): {type_name} => ({{ {members} }});")
}

/// What turns the flat arrays Rust gives back into the game's own values: a reader of each choice and
/// shape they carry, and of a whole array when a value the engine shows is one. None when the engine
/// has no such array.
pub fn flat_readers(game: &Game, plan: &EnginePlan, namer: TypeNamer) -> Written<Vec<String>> {
    let is_showing = plan.flat_shown().next().is_some();
    if !is_showing && plan.reported.is_none() {
        return Ok(Vec::new());
    }
    let mut blocks = vec![NEXT_BLOCK.to_owned()];
    let types = carried_types(game, plan)?.into_iter();
    blocks.extend(types.map(|item| type_reader(game, item, namer)));
    if is_showing {
        blocks.push(VALUE_BLOCK.to_owned());
    }
    Ok(blocks)
}
