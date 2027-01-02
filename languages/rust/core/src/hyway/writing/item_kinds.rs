//! What the symbol of an item's kind says a writer does with the item.

use crate::hyway::HywayItem;

pub const CREATION: &str = "+";
pub const TRANSITION: &str = "#";
pub const FUNCTION: &str = "%";
pub const PREDICATE: &str = "?";
pub const CONSTANT: &str = "=";
pub const STATE: &str = "$";
pub const OPTIONS: &str = "*";
pub const EVENTS: &str = "!";
pub const CHOICE: &str = "|";
pub const SHAPE: &str = "@";
/// The kind of a page file's `## Board`, whose heading has no symbol.
pub const BOARD: &str = "board";

/// Whether the item is a page file's `## Board`, which draws what an engine shows.
pub fn is_board(item: &HywayItem) -> bool {
    item.kind == BOARD
}

/// Whether the item gives a state where there was none.
pub fn is_creation(item: &HywayItem) -> bool {
    item.kind == CREATION
}

/// Whether the item gives a state: a new one, or the next one.
pub fn is_stateful(item: &HywayItem) -> bool {
    is_creation(item) || item.kind == TRANSITION
}

pub fn is_predicate(item: &HywayItem) -> bool {
    item.kind == PREDICATE
}

/// Whether the item is a name for a number, a shape or a table.
pub fn is_constant(item: &HywayItem) -> bool {
    item.kind == CONSTANT
}

/// Whether the item is of a kind that is written as code of its own: it gives a state or a value.
pub fn is_written_kind(item: &HywayItem) -> bool {
    [CREATION, TRANSITION, FUNCTION, PREDICATE].contains(&item.kind.as_str())
}

/// Whether the item is one of the game's own that is written as a function. A wrapping is not,
/// even one that says what its export refuses.
pub fn is_written_item(item: &HywayItem) -> bool {
    !item.sentences.is_empty() && item.wraps.is_empty()
}

/// The type of what a call of `item` provides; "" when it provides nothing.
pub fn provided_type(item: &HywayItem) -> &str {
    if is_predicate(item) {
        crate::hyway::type_names::YES_OR_NO
    } else {
        item.provides.as_deref().unwrap_or("")
    }
}
