use crate::math::random::Rng;

/// Uniformly random index in `0..count` that is not in `occupied`, or `None` when all are.
/// Gives what `random_item` would give of `unoccupied_indices`, without listing them.
#[expect(
    clippy::cast_precision_loss,
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "scales a [0, 1) float by the count like getRandomUnoccupiedIndex in hyway/core, so seeded results match"
)]
pub fn random_unoccupied_index(
    count: usize,
    occupied: impl IntoIterator<Item = usize>,
    rng: &mut impl Rng,
) -> Option<usize> {
    let mut taken = vec![false; count];
    let mut free_count = count;
    for index in occupied {
        if taken.get(index) == Some(&false) {
            taken[index] = true;
            free_count -= 1;
        }
    }
    if free_count == 0 {
        return None;
    }
    let skipped_count = ((rng.next_f64() * free_count as f64) as usize).min(free_count - 1);
    taken
        .iter()
        .enumerate()
        .filter(|(_, is_taken)| !**is_taken)
        .map(|(index, _)| index)
        .nth(skipped_count)
}
