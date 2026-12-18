use crate::math::random::Rng;

/// `count` different items picked uniformly at random without replacement, in the order picked.
/// A partial Fisher-Yates shuffle: one random number per pick.
///
/// # Panics
/// When `count` is above the number of items, with "count must be between 0 and the number of items".
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "scales a [0, 1) float by the remaining length like getRandomSubset in hyway/core, so seeded results match"
)]
pub fn random_subset<T: Clone>(items: &[T], count: usize, rng: &mut impl Rng) -> Vec<T> {
    assert!(
        count <= items.len(),
        "count must be between 0 and the number of items"
    );
    let mut pool = items.to_vec();
    for index in 0..count {
        let remaining = pool.len() - index;
        let pick = index + ((rng.next_f64() * remaining as f64) as usize).min(remaining - 1);
        pool.swap(index, pick);
    }
    pool.truncate(count);
    pool
}
