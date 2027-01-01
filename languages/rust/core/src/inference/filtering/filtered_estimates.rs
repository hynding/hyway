use super::{KalmanEstimate, KalmanModel};

/// The Kalman filter: what is known of each state from the measurements up to it, when `start` is
/// known of the state before the first; `getFilteredEstimates` in hyway/core. `None` for a time
/// without a measurement.
///
/// # Panics
/// When the sizes of the matrices do not fit, or a measurement of what is certain has no noise ("a
/// measurement must have noise").
#[must_use]
pub fn filtered_estimates(
    model: &KalmanModel,
    start: &KalmanEstimate,
    measurements: &[Option<Vec<f64>>],
) -> Vec<KalmanEstimate> {
    let mut estimates: Vec<KalmanEstimate> = Vec::with_capacity(measurements.len());
    for measured in measurements {
        let predicted = model.predicted_estimate(estimates.last().unwrap_or(start));
        estimates.push(match measured {
            Some(numbers) => model.corrected_estimate(&predicted, numbers),
            None => predicted,
        });
    }
    estimates
}
