use crate::math::random::Rng;

/// `count` items picked uniformly at random with replacement, so an item may appear more than once.
///
/// # Panics
/// When `count` is above 0 and `items` is empty, with "items must not be empty".
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "scales a [0, 1) float by the length like getBootstrapSample in hyway/core, so seeded results match"
)]
pub fn bootstrap_sample<T: Clone>(items: &[T], count: usize, rng: &mut impl Rng) -> Vec<T> {
    assert!(count == 0 || !items.is_empty(), "items must not be empty");
    (0..count)
        .map(|_| {
            let index = ((rng.next_f64() * items.len() as f64) as usize).min(items.len() - 1);
            items[index].clone()
        })
        .collect()
}
