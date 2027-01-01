use std::collections::HashSet;

use crate::assertions::{assert_between, assert_positive};
use crate::machine_learning::label_indices;
use crate::math::count_as_number;

/// Items of baskets, by their places among all items.
pub(super) struct FrequentPlaces {
    /// In ascending order.
    pub places: Vec<usize>,
    /// The indices of the baskets that hold them all, in ascending order.
    pub baskets: Vec<usize>,
}

/// The distinct items in order of first appearance, and the sets of them in a `min_support` share of
/// the baskets or more, the smallest sets first (Apriori): a set is only looked at when every set
/// with one item fewer is frequent.
///
/// # Panics
/// When `min_support` is not above 0 ("min support must be above 0") or above 1 ("min support must be
/// between 0 and 1").
pub(super) fn frequent_places<T: Clone + PartialEq>(
    baskets: &[Vec<T>],
    min_support: f64,
) -> (Vec<T>, Vec<FrequentPlaces>) {
    assert_positive(min_support, "min support");
    assert_between(min_support, (0.0, 1.0), "min support");
    let total = count_as_number(baskets.len());
    let is_frequent =
        |set: &FrequentPlaces| count_as_number(set.baskets.len()) / total >= min_support;
    let (items, mut sets) = holding_baskets(baskets);
    sets.retain(is_frequent);
    let mut found = Vec::new();
    while !sets.is_empty() {
        let mut joined = joined_sets(&sets);
        joined.retain(is_frequent);
        found.append(&mut sets);
        sets = joined;
    }
    (items, found)
}

/// The distinct items, and the baskets that each of them is in.
fn holding_baskets<T: Clone + PartialEq>(baskets: &[Vec<T>]) -> (Vec<T>, Vec<FrequentPlaces>) {
    let (items, places) = label_indices(&baskets.concat());
    let mut holding: Vec<Vec<usize>> = vec![Vec::new(); items.len()];
    let mut rest = places.as_slice();
    for (index, basket) in baskets.iter().enumerate() {
        let (own, next) = rest.split_at(basket.len());
        for &place in own {
            // An item counts once in a basket.
            if holding[place].last() != Some(&index) {
                holding[place].push(index);
            }
        }
        rest = next;
    }
    let sets = holding.into_iter().enumerate();
    let sets = sets.map(|(place, baskets)| FrequentPlaces {
        places: vec![place],
        baskets,
    });
    (items, sets.collect())
}

/// Every set with one item more whose parts are all among `sets`.
fn joined_sets(sets: &[FrequentPlaces]) -> Vec<FrequentPlaces> {
    let known: HashSet<&[usize]> = sets.iter().map(|set| set.places.as_slice()).collect();
    let pairs = sets.iter().enumerate().flat_map(|(index, first)| {
        let later = sets[index + 1..].iter();
        later.map(move |second| (first, second))
    });
    pairs
        .filter_map(|(first, second)| joined_set(first, second, &known))
        .collect()
}

/// The two sets as one, when they differ in their last item only and each part of it is known.
fn joined_set(
    first: &FrequentPlaces,
    second: &FrequentPlaces,
    known: &HashSet<&[usize]>,
) -> Option<FrequentPlaces> {
    let (last, shared) = second.places.split_last()?;
    if !first.places.starts_with(shared) {
        return None;
    }
    let mut places = first.places.clone();
    places.push(*last);
    let is_known = |left: usize| {
        let mut part = places.clone();
        part.remove(left);
        known.contains(part.as_slice())
    };
    if !(0..shared.len()).all(is_known) {
        return None;
    }
    let held = first.baskets.iter().copied();
    let baskets = held.filter(|basket| second.baskets.binary_search(basket).is_ok());
    Some(FrequentPlaces {
        baskets: baskets.collect(),
        places,
    })
}
