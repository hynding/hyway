use super::Rng;

/// True with the given probability.
///
/// # Panics
///
/// Unless `0.0 <= probability <= 1.0`.
pub fn random_boolean(probability: f64, rng: &mut impl Rng) -> bool {
    assert!(
        (0.0..=1.0).contains(&probability),
        "Probability must be between 0 and 1"
    );
    rng.next_f64() < probability
}
