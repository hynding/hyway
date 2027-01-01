/// The logarithm of the sum of the numbers whose logarithms are given, for numbers too small or too
/// large to add up themselves; `getLogSum` in hyway/core.
#[must_use]
pub fn log_sum(logarithms: &[f64]) -> f64 {
    let highest = logarithms.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    if highest == f64::NEG_INFINITY {
        return highest;
    }
    let parts = logarithms.iter().map(|value| (value - highest).exp());
    highest + parts.sum::<f64>().ln()
}
