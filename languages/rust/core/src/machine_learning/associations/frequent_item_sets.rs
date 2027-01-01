use super::frequent_places::frequent_places;
use super::ItemSet;
use crate::math::count_as_number;

/// The sets of items that are in a `min_support` share of the baskets or more, found by Apriori: the
/// smallest sets first, the items in order of first appearance; `getFrequentItemSets` in hyway/core.
/// An item counts once in a basket.
///
/// # Panics
/// When `min_support` is not above 0 ("min support must be above 0") or above 1 ("min support must be
/// between 0 and 1").
#[must_use]
pub fn frequent_item_sets<T: Clone + PartialEq>(
    baskets: &[Vec<T>],
    min_support: f64,
) -> Vec<ItemSet<T>> {
    let (items, sets) = frequent_places(baskets, min_support);
    sets.iter()
        .map(|set| ItemSet {
            items: set
                .places
                .iter()
                .map(|&place| items[place].clone())
                .collect(),
            support: count_as_number(set.baskets.len()) / count_as_number(baskets.len()),
        })
        .collect()
}
