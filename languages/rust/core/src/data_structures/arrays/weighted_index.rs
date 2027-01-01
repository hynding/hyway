use crate::math::random::Rng;

/// An index picked at random, as likely as its share of all the weights, with one random number.
/// `None` when no weight is above 0.
///
/// # Panics
/// When a weight is below 0 or not a number, with "weights must be at least 0".
pub fn weighted_index(weights: &[f64], rng: &mut impl Rng) -> Option<usize> {
    assert!(
        weights.iter().all(|&weight| weight >= 0.0),
        "weights must be at least 0"
    );
    let last_possible = weights.iter().rposition(|&weight| weight > 0.0)?;
    let total = weights.iter().fold(0.0, |sum, weight| sum + weight);
    let mut remaining = rng.next_f64() * total;
    for (index, &weight) in weights.iter().enumerate() {
        if remaining < weight {
            return Some(index);
        }
        remaining -= weight;
    }
    // Rounding can leave a sliver past the last weight.
    Some(last_possible)
}
