use super::mean;

/// The mean squared distance of the values from their mean (the variance of a whole population);
/// `getVariance` in hyway/core.
///
/// # Panics
/// When `values` is empty, with "values must not be empty".
#[must_use]
pub fn variance(values: &[f64]) -> f64 {
    let middle = mean(values);
    let squares: Vec<f64> = values
        .iter()
        .map(|value| (value - middle) * (value - middle))
        .collect();
    mean(&squares)
}
