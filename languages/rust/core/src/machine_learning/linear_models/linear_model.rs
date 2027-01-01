use crate::math::linear_algebra::dot_product;

/// A sum of the features, each times its weight, and a bias.
#[derive(Clone, Debug, PartialEq)]
pub struct LinearModel {
    /// A weight per feature.
    pub weights: Vec<f64>,
    /// What is added to the weighted features.
    pub bias: f64,
}

impl LinearModel {
    /// What the model makes of the sample; `getLinearPrediction` in hyway/core.
    ///
    /// # Panics
    /// When the sample does not have a feature per weight, with "vectors must have the same length".
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> f64 {
        dot_product(&self.weights, sample) + self.bias
    }
}
