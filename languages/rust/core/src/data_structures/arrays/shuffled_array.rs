use crate::math::random::Rng;

/// A shuffled copy of the items (Fisher-Yates, from the last item down).
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "scales a [0, 1) float by the count like getShuffledArray in hyway/core, so seeded results match"
)]
pub fn shuffled_array<T: Clone>(items: &[T], rng: &mut impl Rng) -> Vec<T> {
    let mut shuffled = items.to_vec();
    for i in (1..shuffled.len()).rev() {
        let j = ((rng.next_f64() * (i + 1) as f64) as usize).min(i);
        shuffled.swap(i, j);
    }
    shuffled
}
