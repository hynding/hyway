/// The nth harmonic number, 1 + 1/2 + ... + 1/n, summed from 1 up; 0 for n = 0.
#[must_use]
#[expect(
    clippy::cast_precision_loss,
    reason = "adds 1/k as floats like getHarmonicNumber in hyway/core"
)]
pub fn harmonic_number(n: usize) -> f64 {
    (1..=n).fold(0.0, |total, k| total + 1.0 / k as f64)
}
