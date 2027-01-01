use super::part_likelihood::part_log_likelihoods;
use super::{GaussianMixtureOptions, GaussianPart};
use crate::assertions::assert_at_least;
use crate::machine_learning::clustering::{KMeans, KMeansOptions};
use crate::math::linear_algebra::transposed_matrix;
use crate::math::random::Rng;
use crate::math::statistics::{log_sum, softmax};

/// Bells that samples come from.
#[derive(Clone, Debug, PartialEq)]
pub struct GaussianMixture {
    /// The bells.
    pub parts: Vec<GaussianPart>,
    /// The logarithm of how likely the samples were by the parts of the round before the last.
    pub log_likelihood: f64,
    /// Whether another round would gain nothing.
    pub is_settled: bool,
}

impl GaussianMixture {
    /// Expectation–maximization for a mixture of bells (Gaussians): like k-means, which it starts
    /// from, but the clusters may be long, tilted and of any size, and a sample may belong a little to
    /// each; `getGaussianMixture` in hyway/core.
    ///
    /// # Panics
    /// When there are to be no parts ("part count must be a whole number of at least 1"), or k-means
    /// cannot start, see [`KMeans::new`].
    pub fn new(samples: &[Vec<f64>], options: GaussianMixtureOptions, rng: &mut impl Rng) -> Self {
        assert_at_least(options.part_count, 1, "part count");
        let mut mixture = Self::starting(
            KMeans::new(samples, KMeansOptions::new(options.part_count), rng),
            samples,
        );
        for _ in 0..options.max_rounds {
            let gain = mixture.improve(samples);
            mixture.is_settled = gain <= options.tolerance;
            if mixture.is_settled {
                break;
            }
        }
        mixture
    }

    /// A part for each cluster.
    fn starting(means: KMeans, samples: &[Vec<f64>]) -> Self {
        let clusters = means.clusters;
        let centers = means.centers.into_iter().enumerate();
        let parts = centers.map(|(cluster, center)| {
            let is_own = |&own: &usize| if own == cluster { 1.0 } else { 0.0 };
            let weights: Vec<f64> = clusters.iter().map(is_own).collect();
            let mut part = GaussianPart::around(center);
            part.fit(samples, &weights);
            part
        });
        Self {
            parts: parts.collect(),
            log_likelihood: f64::NEG_INFINITY,
            is_settled: false,
        }
    }

    /// Fits every part to the samples as much as they belong to it now. Gives how much likelier the
    /// samples were than the round before.
    fn improve(&mut self, samples: &[Vec<f64>]) -> f64 {
        let likelihoods = part_log_likelihoods(&self.parts, samples);
        let belongings: Vec<Vec<f64>> = likelihoods.iter().map(|row| softmax(row)).collect();
        for (part, weights) in self.parts.iter_mut().zip(transposed_matrix(&belongings)) {
            part.fit(samples, &weights);
        }
        let next = likelihoods.iter().fold(0.0, |sum, row| sum + log_sum(row));
        let gain = next - self.log_likelihood;
        self.log_likelihood = next;
        gain
    }
}
