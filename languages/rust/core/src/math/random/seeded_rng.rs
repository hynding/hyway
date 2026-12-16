use super::Rng;

/// Deterministic seedable generator (`SplitMix64`). Useful for tests and replays.
#[derive(Clone, Debug)]
pub struct SeededRng(u64);

/// Bits of an `f64` mantissa, the most a value in `[0, 1)` can carry exactly.
const MANTISSA_BITS: u32 = 53;

impl SeededRng {
    /// A generator whose sequence is fixed by `seed`.
    #[must_use]
    pub fn new(seed: u64) -> Self {
        Self(seed)
    }
}

impl Rng for SeededRng {
    #[expect(
        clippy::cast_precision_loss,
        reason = "keeps only the top 53 bits, which an f64 holds exactly"
    )]
    fn next_f64(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^= z >> 31;
        (z >> (u64::BITS - MANTISSA_BITS)) as f64 / (1u64 << MANTISSA_BITS) as f64
    }
}
