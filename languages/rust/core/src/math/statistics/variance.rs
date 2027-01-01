use super::{centred_values, mean};

/// The mean squared distance of the values from their mean (the variance of a whole population);
/// `getVariance` in hyway/core.
///
/// # Panics
/// When `values` is empty, with "values must not be empty".
#[must_use]
pub fn variance(values: &[f64]) -> f64 {
    let distances = centred_values(values);
    let squares: Vec<f64> = distances.iter().map(|value| value * value).collect();
    mean(&squares)
}
