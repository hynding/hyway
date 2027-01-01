use std::collections::HashMap;

use super::frequent_places::frequent_places;
use super::{AssociationOptions, AssociationRule};
use crate::assertions::assert_between;
use crate::math::count_as_number;

/// Which items go with which: the rules that hold in a `min_support` share of the baskets or more,
/// and in a `min_confidence` share or more of those with the given items; `getAssociationRules` in
/// hyway/core. In the order of the item sets they come from, as
/// [`frequent_item_sets`](super::frequent_item_sets) gives them.
///
/// # Panics
/// When an option is not between 0 and 1, or `min_support` is 0, with a message that names it.
#[must_use]
pub fn association_rules<T: Clone + PartialEq>(
    baskets: &[Vec<T>],
    options: AssociationOptions,
) -> Vec<AssociationRule<T>> {
    assert_between(options.min_confidence, (0.0, 1.0), "min confidence");
    let (items, sets) = frequent_places(baskets, options.min_support);
    let total = count_as_number(baskets.len());
    let counts: HashMap<&[usize], f64> = sets
        .iter()
        .map(|set| (set.places.as_slice(), count_as_number(set.baskets.len())))
        .collect();
    let items_at = |places: &[usize]| places.iter().map(|&place| items[place].clone()).collect();
    let partings = sets.iter().flat_map(|set| {
        let count = count_as_number(set.baskets.len());
        let ways = partings(&set.places).into_iter();
        ways.map(move |parting| (count, parting))
    });
    partings
        .map(|(count, Parting { given, implied })| {
            // Every part of a frequent set is frequent, so its count is there.
            let confidence = count / counts[given.as_slice()];
            AssociationRule {
                given: items_at(&given),
                implied: items_at(&implied),
                support: count / total,
                confidence,
                lift: confidence * total / counts[implied.as_slice()],
            }
        })
        .filter(|rule| rule.confidence >= options.min_confidence)
        .collect()
}

/// Items in two parts, neither empty.
#[derive(Clone, Default)]
struct Parting {
    given: Vec<usize>,
    implied: Vec<usize>,
}

/// Every way to part the items in two: each next item doubles the ways.
fn partings(places: &[usize]) -> Vec<Parting> {
    let mut ways = vec![Parting::default()];
    for &place in places {
        let mut giving = ways.clone();
        for way in &mut ways {
            way.implied.push(place);
        }
        for way in &mut giving {
            way.given.push(place);
        }
        ways.append(&mut giving);
    }
    // The first way gives nothing, and the last implies nothing.
    ways.pop();
    ways.remove(0);
    ways
}
