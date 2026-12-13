/// Source of randomness; implement it to plug in any RNG.
pub trait Rng {
    /// Returns a value in `[0, 1)`.
    fn next_f64(&mut self) -> f64;
}
