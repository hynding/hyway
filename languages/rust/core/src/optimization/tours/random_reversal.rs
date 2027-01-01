use super::stretch::stretch;
use crate::math::random::Rng;

/// The items with a random stretch of them the other way round (a 2-opt move), which takes two crossing
/// ways out of a tour. A neighbour for simulated annealing and a mutant for a genetic algorithm.
pub fn random_reversal<T: Clone>(items: &[T], rng: &mut impl Rng) -> Vec<T> {
    let mut reversed = items.to_vec();
    if let Some(stretch) = stretch(items.len(), rng) {
        reversed[stretch].reverse();
    }
    reversed
}
