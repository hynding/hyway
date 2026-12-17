use crate::math::random::Rng;

/// Uniformly random element, or `None` when the slice is empty.
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "scales a [0, 1) float by the length like getRandomItem in hyway/core, so seeded results match"
)]
pub fn random_item<'a, T>(items: &'a [T], rng: &mut impl Rng) -> Option<&'a T> {
    if items.is_empty() {
        return None;
    }
    let index = ((rng.next_f64() * items.len() as f64) as usize).min(items.len() - 1);
    items.get(index)
}
