use super::KalmanEstimate;
use crate::math::linear_algebra::{
    dot_product, linear_solution, matrix_product, matrix_sum, transposed_matrix,
};

/// How something moves, and what can be measured of it.
#[derive(Clone, Debug, PartialEq)]
pub struct KalmanModel {
    /// Turns a state into the next one.
    pub transition: Vec<Vec<f64>>,
    /// How the next state may differ from that (a covariance).
    pub transition_noise: Vec<Vec<f64>>,
    /// Turns a state into what is measured of it.
    pub measurement: Vec<Vec<f64>>,
    /// How a measurement may differ from that (a covariance).
    pub measurement_noise: Vec<Vec<f64>>,
}

impl KalmanModel {
    /// What is known of the next state before it is measured (the Kalman filter's first half);
    /// `getPredictedEstimate` in hyway/core.
    ///
    /// # Panics
    /// When the sizes of the matrices do not fit.
    #[must_use]
    pub fn predicted_estimate(&self, estimate: &KalmanEstimate) -> KalmanEstimate {
        let moved = matrix_product(&self.transition, &estimate.covariance);
        let spread = matrix_product(&moved, &transposed_matrix(&self.transition));
        let rows = self.transition.iter();
        KalmanEstimate {
            mean: rows.map(|row| dot_product(row, &estimate.mean)).collect(),
            covariance: matrix_sum(&spread, &self.transition_noise),
        }
    }

    /// What is known of a state once it is measured (the Kalman filter's second half);
    /// `getCorrectedEstimate` in hyway/core.
    ///
    /// # Panics
    /// When the sizes of the matrices do not fit, or a measurement of what is certain has no noise
    /// ("a measurement must have noise").
    #[must_use]
    pub fn corrected_estimate(
        &self,
        estimate: &KalmanEstimate,
        measured: &[f64],
    ) -> KalmanEstimate {
        // How the state and its measurement vary together: a row per number of the state.
        let turned = transposed_matrix(&self.measurement);
        let shared = matrix_product(&estimate.covariance, &turned);
        let expected_spread = matrix_product(&self.measurement, &shared);
        let spread = matrix_sum(&expected_spread, &self.measurement_noise);
        // How far to go from the prediction towards the measurement.
        let gain_of =
            |row: &Vec<f64>| linear_solution(&spread, row).expect("a measurement must have noise");
        let gain: Vec<Vec<f64>> = shared.iter().map(gain_of).collect();
        let pairs = self.measurement.iter().zip(measured);
        let surprise: Vec<f64> = pairs
            .map(|(row, value)| value - dot_product(row, &estimate.mean))
            .collect();
        let mut removed = matrix_product(&gain, &transposed_matrix(&shared));
        for value in removed.iter_mut().flatten() {
            *value = -*value;
        }
        let pairs = estimate.mean.iter().zip(&gain);
        KalmanEstimate {
            mean: pairs
                .map(|(value, row)| value + dot_product(row, &surprise))
                .collect(),
            covariance: matrix_sum(&estimate.covariance, &removed),
        }
    }
}
