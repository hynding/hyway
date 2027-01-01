use std::ops::RangeInclusive;

use crate::data_structures::arrays::random_item;
use crate::math::random::Rng;

/// A random stretch of `count` places, with two random numbers; `None` when there are none.
pub(super) fn stretch(count: usize, rng: &mut impl Rng) -> Option<RangeInclusive<usize>> {
    let places: Vec<usize> = (0..count).collect();
    let first = *random_item(&places, rng)?;
    let second = *random_item(&places, rng)?;
    Some(first.min(second)..=first.max(second))
}
