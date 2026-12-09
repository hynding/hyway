use super::Rng;

/// Uniform integer in `[min, max]`; the bounds may be given in either order.
pub fn random_integer(a: i64, b: i64, rng: &mut impl Rng) -> i64 {
    let (min, max) = (a.min(b), a.max(b));
    let span = (max - min + 1) as f64;
    (min + (rng.next_f64() * span) as i64).min(max)
}
