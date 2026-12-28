use super::Rng;

/// A uniformly random number from `low` up to, but not including, `high`; `getRandomNumber` in
/// hyway/core.
pub fn random_number(low: f64, high: f64, rng: &mut impl Rng) -> f64 {
    low + rng.next_f64() * (high - low)
}
