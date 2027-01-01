use std::f64::consts::TAU;

use super::GaussianPart;
use crate::math::linear_algebra::{cholesky_factor, dot_product};

/// How likely a part is to bring forth a sample, ready to be told for many samples.
struct PartLikelihood<'a> {
    mean: &'a [f64],
    factor: Vec<Vec<f64>>,
    /// The logarithm of it at the mean.
    highest: f64,
}

impl<'a> PartLikelihood<'a> {
    fn new(part: &'a GaussianPart) -> Self {
        let factor =
            cholesky_factor(&part.covariance).expect("a covariance must be positive definite");
        let diagonal = factor.iter().enumerate().map(|(place, row)| row[place]);
        let highest = diagonal.fold(part.share.ln(), |sum, deviation| {
            sum - (deviation * TAU.sqrt()).ln()
        });
        Self {
            mean: &part.mean,
            factor,
            highest,
        }
    }

    fn logarithm(&self, sample: &[f64]) -> f64 {
        assert!(
            sample.len() == self.mean.len(),
            "sample must have as many features as the mixture"
        );
        // How far the sample is from the mean, in deviations along directions that vary on their own.
        let mut distances: Vec<f64> = Vec::with_capacity(sample.len());
        for (place, row) in self.factor.iter().enumerate() {
            let known = dot_product(&row[..place], &distances);
            distances.push((sample[place] - self.mean[place] - known) / row[place]);
        }
        self.highest - dot_product(&distances, &distances) / 2.0
    }
}

/// For each sample, the logarithm of how likely each part is to bring it forth, its share counted in;
/// `getPartLogLikelihoods` in hyway/core.
///
/// # Panics
/// When a covariance is not one ("a covariance must be positive definite") or a sample does not fit
/// ("sample must have as many features as the mixture").
pub(super) fn part_log_likelihoods(parts: &[GaussianPart], samples: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let likelihoods: Vec<PartLikelihood<'_>> = parts.iter().map(PartLikelihood::new).collect();
    let logarithms_of = |sample: &Vec<f64>| {
        let parts = likelihoods.iter();
        parts
            .map(|likelihood| likelihood.logarithm(sample))
            .collect()
    };
    samples.iter().map(logarithms_of).collect()
}
