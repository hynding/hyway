use crate::math::linear_algebra::transposed_matrix;
use crate::math::statistics::{mean, variance};

/// Added to every variance, so that a feature that never varies divides nothing by 0.
const LEAST_VARIANCE: f64 = 1e-9;

/// What naive Bayes knows of the samples of one label.
#[derive(Clone, Debug, PartialEq)]
pub struct NaiveBayesClass<L> {
    /// The label they all have.
    pub label: L,
    /// The label's share of the training set.
    pub share: f64,
    /// The mean of each feature.
    pub means: Vec<f64>,
    /// The variance of each feature, above 0.
    pub variances: Vec<f64>,
}

impl<L> NaiveBayesClass<L> {
    /// What is usual for `samples`, which are `share` of the training set.
    pub(super) fn new(label: L, share: f64, samples: &[Vec<f64>]) -> Self {
        let features = transposed_matrix(samples);
        let variances = features.iter().map(|values| variance(values));
        Self {
            label,
            share,
            means: features.iter().map(|values| mean(values)).collect(),
            variances: variances.map(|value| value + LEAST_VARIANCE).collect(),
        }
    }

    /// The logarithm of how likely the sample is in the class, all but what every class has in
    /// common.
    pub(super) fn log_likelihood(&self, sample: &[f64]) -> f64 {
        assert!(
            sample.len() == self.means.len(),
            "sample must have as many features as the training set"
        );
        let usual = self.means.iter().zip(&self.variances);
        let features = sample.iter().zip(usual);
        features.fold(self.share.ln(), |sum, (value, (mean, variance))| {
            let distance = value - mean;
            sum - f64::midpoint(variance.ln(), distance * distance / variance)
        })
    }
}
