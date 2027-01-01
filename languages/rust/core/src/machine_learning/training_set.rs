use super::feature_count;

/// Samples to learn from (each a list of feature values) and the label of each sample, in the same order.
#[derive(Debug)]
pub struct TrainingSet<'a, L> {
    /// Feature values, one list per sample.
    pub samples: &'a [Vec<f64>],
    /// The label of each sample.
    pub labels: &'a [L],
}

// Written by hand: derive would require `L: Copy`, but only the borrowed slices are copied.
impl<L> Clone for TrainingSet<'_, L> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<L> Copy for TrainingSet<'_, L> {}

impl<L> TrainingSet<'_, L> {
    /// The number of features; `getTrainingFeatureCount` in hyway/core.
    ///
    /// # Panics
    /// When the samples are unusable (see [`feature_count`]) or the labels' length differs
    /// ("samples and labels must have the same length").
    pub(crate) fn feature_count(self) -> usize {
        let count = feature_count(self.samples);
        assert!(
            self.labels.len() == self.samples.len(),
            "samples and labels must have the same length"
        );
        count
    }
}
