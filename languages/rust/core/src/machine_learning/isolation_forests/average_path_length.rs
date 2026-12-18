use crate::math::statistics::harmonic_number;

/// Average path length of an unsuccessful search in a binary search tree of `size` items,
/// 2 H(size - 1) - 2 (size - 1) / size; 0 for a size of 0 or 1. Isolation forests use it to
/// normalise path lengths and to stand in for the splits a leaf of `size` samples would still need.
#[must_use]
#[expect(
    clippy::cast_precision_loss,
    reason = "divides sizes as floats like getAveragePathLength in hyway/core"
)]
pub fn average_path_length(size: usize) -> f64 {
    if size <= 1 {
        return 0.0;
    }
    2.0 * harmonic_number(size - 1) - (2.0 * (size - 1) as f64) / size as f64
}
