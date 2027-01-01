/// What is known of a state.
#[derive(Clone, Debug, PartialEq)]
pub struct KalmanEstimate {
    /// The best guess.
    pub mean: Vec<f64>,
    /// How far off the mean may be.
    pub covariance: Vec<Vec<f64>>,
}
