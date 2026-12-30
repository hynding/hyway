use super::LANGUAGE;
use crate::hyway::writing::item_kinds::SHAPE;
use crate::hyway::HywayItem;

/// Whether the item wraps a Rust type and lists none of its fields, so that nothing says what it
/// holds: it is then neither copied bit by bit nor taken to be equal to itself. A type written in
/// other words where it is used, such as a borrowed random, is left out.
pub fn is_opaque_type(item: &HywayItem) -> bool {
    let wrapped = item.wraps.get(LANGUAGE);
    item.kind == SHAPE
        && item.fields.is_empty()
        && wrapped.is_some_and(|wrapped| wrapped.written_as.is_none())
}
