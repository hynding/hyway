use super::LANGUAGE;
use crate::hyway::HywayItem;

const ITERATOR: &str = "impl IntoIterator<";

/// Whether the Rust export the item wraps goes through its input at `index` once, uncollected.
pub fn is_taking_iterator(item: &HywayItem, index: usize) -> bool {
    let taken = item.inputs.get(index).and_then(|input| {
        let wrapped = item.wraps.get(LANGUAGE)?;
        wrapped.taking.get(&input.name)
    });
    taken.is_some_and(|taken| taken.starts_with(ITERATOR))
}
