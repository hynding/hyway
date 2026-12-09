/// Source of randomness; implement it to plug in any RNG.
pub trait Rng {
    /// Returns a value in `[0, 1)`.
    fn next_f64(&mut self) -> f64;
}

/// Deterministic seedable generator (SplitMix64). Useful for tests and replays.
#[derive(Clone, Debug)]
pub struct SeededRng(u64);

impl SeededRng {
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl Rng for SeededRng {
    fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z >> 11) as f64 / (1u64 << 53) as f64
    }
}

/// True with the given probability. Panics unless `0.0 <= probability <= 1.0`.
pub fn random_boolean(probability: f64, rng: &mut impl Rng) -> bool {
    assert!((0.0..=1.0).contains(&probability), "Probability must be between 0 and 1");
    rng.next_f64() < probability
}

/// Uniform integer in `[min, max]`; the bounds may be given in either order.
pub fn random_integer(a: i64, b: i64, rng: &mut impl Rng) -> i64 {
    let (min, max) = (a.min(b), a.max(b));
    let span = (max - min + 1) as f64;
    (min + (rng.next_f64() * span) as i64).min(max)
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Fixed(f64);
    impl Rng for Fixed {
        fn next_f64(&mut self) -> f64 {
            self.0
        }
    }

    #[test]
    fn seeded_rng_is_deterministic_and_in_range() {
        let (mut a, mut b) = (SeededRng::new(5), SeededRng::new(5));
        for _ in 0..100 {
            let v = a.next_f64();
            assert_eq!(v, b.next_f64());
            assert!((0.0..1.0).contains(&v));
        }
    }

    #[test]
    fn boolean_and_integer() {
        assert!(random_boolean(0.5, &mut Fixed(0.4)));
        assert!(!random_boolean(0.5, &mut Fixed(0.5)));
        assert_eq!(random_integer(3, 0, &mut Fixed(0.0)), 0);
        assert_eq!(random_integer(0, 3, &mut Fixed(0.999_999)), 3);
    }
}
