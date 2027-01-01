use super::part_likelihood::part_log_likelihoods;
use super::GaussianPart;
use crate::math::statistics::softmax;

/// How likely the sample is to come from each part; `getMixtureProbabilities` in hyway/core.
///
/// # Panics
/// When a covariance is not one ("a covariance must be positive definite") or the sample does not
/// fit ("sample must have as many features as the mixture").
#[must_use]
pub fn mixture_probabilities(parts: &[GaussianPart], sample: &[f64]) -> Vec<f64> {
    softmax(&part_log_likelihoods(parts, &[sample.to_vec()])[0])
}
