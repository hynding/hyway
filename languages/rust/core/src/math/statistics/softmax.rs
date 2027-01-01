/// Shares that add up to 1, each in proportion to e to the power of its value: the higher a value,
/// the larger its share. Turns scores, or the logarithms of chances, into chances; `getSoftmax` in
/// hyway/core.
#[must_use]
pub fn softmax(values: &[f64]) -> Vec<f64> {
    // Measured from the highest, no power can overflow.
    let highest = values.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let powers: Vec<f64> = values.iter().map(|value| (value - highest).exp()).collect();
    let total: f64 = powers.iter().sum();
    powers.iter().map(|power| power / total).collect()
}
