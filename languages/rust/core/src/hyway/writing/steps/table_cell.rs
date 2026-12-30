use crate::hyway::writing::item_kinds::SHAPE;
use crate::hyway::writing::scope::Scope;
use crate::hyway::writing::{refusal, Written};
use crate::hyway::{type_names, HywayItem, HywayStepLine, HywayStepLineKind};

/// Whether the item is a shape whose fields a table can name, the game's own or a library's.
pub fn is_named_shape(item: &HywayItem) -> bool {
    item.kind == SHAPE && !item.fields.is_empty()
}

/// Whether the line reads the table under the step's sentence, which the step then takes.
pub fn is_table_line(line: &HywayStepLine) -> bool {
    matches!(
        line.kind,
        HywayStepLineKind::Fill(_) | HywayStepLineKind::Table { .. }
    )
}

/// What fills a table read as `type_name`: for a list of its rows, a choice, by its words, or
/// *count*, by its digits; for a list of a shape, the shape, by a row under the names of its
/// fields. Fails for any other type.
pub fn table_cell<'t>(scope: &Scope, type_name: &'t str) -> Written<&'t str> {
    let row = type_names::item(type_name);
    let is_shape = || scope.game.items.get(row).is_some_and(is_named_shape);
    if type_names::is_list(row) {
        return Ok(type_names::item(row));
    }
    if type_names::is_list(type_name) && is_shape() {
        return Ok(row);
    }
    Err(refusal(format!(
        "hyway cannot read a table as \"{type_name}\" yet, only as a list of lists of a choice or \
         of counts, or as a list of a shape"
    )))
}
