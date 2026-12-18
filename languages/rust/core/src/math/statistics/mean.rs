/// Arithmetic mean of the values, summed in order.
///
/// # Panics
/// When `values` is empty, with "values must not be empty".
#[must_use]
#[expect(
    clippy::cast_precision_loss,
    reason = "divides by the count as a float like getMean in hyway/core"
)]
pub fn mean(values: &[f64]) -> f64 {
    assert!(!values.is_empty(), "values must not be empty");
    let total = values.iter().fold(0.0, |sum, value| sum + value);
    total / values.len() as f64
}
