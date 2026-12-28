use super::Rng;

/// Uniform integer in `[min, max]`; the bounds may be given in either order.
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    reason = "scales a [0, 1) float by the span like getRandomInteger in hyway/core, so seeded results match"
)]
pub fn random_integer(bound: i64, other_bound: i64, rng: &mut impl Rng) -> i64 {
    let (min, max) = (bound.min(other_bound), bound.max(other_bound));
    let span = (max - min + 1) as f64;
    (min + (rng.next_f64() * span) as i64).min(max)
}
