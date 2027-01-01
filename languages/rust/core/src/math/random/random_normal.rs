use std::f64::consts::TAU;

use super::Rng;

/// A random number from the bell curve (normal distribution) around `mean`; two of three are less
/// than `deviation` away from it. Draws two random numbers (Box–Muller); `getRandomNormal` in
/// hyway/core.
pub fn random_normal(mean: f64, deviation: f64, rng: &mut impl Rng) -> f64 {
    let length = (2.0 * -(1.0 - rng.next_f64()).ln()).sqrt();
    mean + deviation * length * (TAU * rng.next_f64()).cos()
}
