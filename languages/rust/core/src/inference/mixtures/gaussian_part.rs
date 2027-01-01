use crate::math::count_as_number;
use crate::math::linear_algebra::transposed_matrix;

/// Added to every variance, so that a part never closes in on a single sample.
const LEAST_VARIANCE: f64 = 1e-6;

/// One bell of a mixture.
#[derive(Clone, Debug, PartialEq)]
pub struct GaussianPart {
    /// The share of all samples that come from it.
    pub share: f64,
    /// Its middle.
    pub mean: Vec<f64>,
    /// How its features vary, and vary together.
    pub covariance: Vec<Vec<f64>>,
}

impl GaussianPart {
    /// A part as wide as 1 in every direction, which no sample belongs to yet.
    pub(super) fn around(mean: Vec<f64>) -> Self {
        let mut covariance = vec![vec![0.0; mean.len()]; mean.len()];
        for (place, row) in covariance.iter_mut().enumerate() {
            row[place] = 1.0;
        }
        Self {
            share: 0.0,
            mean,
            covariance,
        }
    }

    /// Fits the part to the samples when each belongs to it as much as its weight says. One that no
    /// sample belongs to stays where it is.
    pub(super) fn fit(&mut self, samples: &[Vec<f64>], weights: &[f64]) {
        let total = weights.iter().fold(0.0, |sum, weight| sum + weight);
        self.share = total / count_as_number(samples.len());
        if total == 0.0 {
            return;
        }
        let weighted_mean = |values: &[f64]| {
            let pairs = values.iter().zip(weights);
            pairs.fold(0.0, |sum, (value, weight)| sum + value * weight) / total
        };
        let mut features = transposed_matrix(samples);
        self.mean = features
            .iter()
            .map(|values| weighted_mean(values))
            .collect();
        for (values, mean) in features.iter_mut().zip(&self.mean) {
            for value in values {
                *value -= mean;
            }
        }
        let covariance_of = |(feature, other): (&[f64], &[f64])| {
            let pairs = feature.iter().zip(other);
            let products: Vec<f64> = pairs.map(|(value, other)| value * other).collect();
            weighted_mean(&products)
        };
        for (feature, row) in features.iter().zip(&mut self.covariance) {
            for (other, covariance) in features.iter().zip(row) {
                *covariance = covariance_of((feature, other));
            }
        }
        for (place, row) in self.covariance.iter_mut().enumerate() {
            row[place] += LEAST_VARIANCE;
        }
    }
}
