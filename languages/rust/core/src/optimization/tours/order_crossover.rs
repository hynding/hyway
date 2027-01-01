use std::collections::HashSet;
use std::hash::Hash;

use super::stretch::stretch;
use crate::math::random::Rng;

/// A child of two orders of the same different items: a random stretch of the first parent, where it
/// stood, and around it the other items in the order of the second. For a genetic algorithm on tours.
///
/// # Panics
/// When the parents differ in length, with "parents must have the same length".
pub fn order_crossover<T: Clone + Eq + Hash>(
    [parent, other_parent]: [&[T]; 2],
    rng: &mut impl Rng,
) -> Vec<T> {
    assert!(
        parent.len() == other_parent.len(),
        "parents must have the same length"
    );
    let Some(stretch) = stretch(parent.len(), rng) else {
        return Vec::new();
    };
    let from = *stretch.start();
    let stretch = &parent[stretch];
    let kept: HashSet<&T> = stretch.iter().collect();
    let mut child: Vec<T> = other_parent
        .iter()
        .filter(|item| !kept.contains(item))
        .cloned()
        .collect();
    child.splice(from..from, stretch.iter().cloned());
    child
}
