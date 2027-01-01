use super::mean;

/// How far each value is from the mean of them all; `getCentredValues` in hyway/core.
///
/// # Panics
/// When `values` is empty, with "values must not be empty".
#[must_use]
pub fn centred_values(values: &[f64]) -> Vec<f64> {
    let middle = mean(values);
    values.iter().map(|value| value - middle).collect()
}
