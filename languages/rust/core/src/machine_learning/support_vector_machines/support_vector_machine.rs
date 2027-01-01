use super::settlement::{settle, Pull};
use super::{SupportVector, SupportVectorOptions};
use crate::assertions::assert_positive;
use crate::machine_learning::{label_indices, TrainingSet};

/// The samples next to the border between two labels, which hold it in place.
#[derive(Clone, Debug, PartialEq)]
pub struct SupportVectorMachine<L, K> {
    /// The label of a score of 0 or more, then that of a score below 0.
    pub labels: [L; 2],
    /// The samples that hold the border.
    pub vectors: Vec<SupportVector>,
    /// What is added to the weighted likenesses.
    pub bias: f64,
    /// How alike two samples are.
    pub kernel: K,
}

impl<L: Clone + PartialEq, K: Fn(&[f64], &[f64]) -> f64> SupportVectorMachine<L, K> {
    /// A support vector machine: the border between two labels that leaves the widest gap on both
    /// sides, straight with the kernel [`dot_product`](crate::math::linear_algebra::dot_product), or
    /// bent by one such as [`radial_kernel`](super::radial_kernel); `getSupportVectorMachine` in
    /// hyway/core. Trained by sequential minimal optimization, two samples at a time, without
    /// chance.
    ///
    /// # Panics
    /// When the training set is unusable, the penalty is not above 0 ("penalty must be above 0"),
    /// or there are not two labels ("a support vector machine needs exactly two labels").
    #[must_use]
    pub fn new(training_set: TrainingSet<'_, L>, options: SupportVectorOptions, kernel: K) -> Self {
        training_set.feature_count();
        assert_positive(options.penalty, "penalty");
        let samples = training_set.samples;
        let (labels, places) = label_indices(training_set.labels);
        let labels: [L; 2] = labels
            .try_into()
            .unwrap_or_else(|_| panic!("a support vector machine needs exactly two labels"));
        let likenesses: Vec<Vec<f64>> = samples
            .iter()
            .map(|sample| samples.iter().map(|other| kernel(sample, other)).collect())
            .collect();
        let pull_of = |&place: &usize| {
            let (low, high, shortfall) = if place == 0 {
                (0.0, options.penalty, 1.0)
            } else {
                (-options.penalty, 0.0, -1.0)
            };
            Pull {
                weight: 0.0,
                low,
                high,
                shortfall,
            }
        };
        let mut pulls: Vec<Pull> = places.iter().map(pull_of).collect();
        let bias = settle(&mut pulls, &likenesses, options);
        let pulled = samples.iter().zip(&pulls);
        let vectors = pulled
            .filter(|(_, pull)| pull.weight != 0.0)
            .map(|(sample, pull)| SupportVector {
                sample: sample.clone(),
                weight: pull.weight,
            });
        Self {
            labels,
            vectors: vectors.collect(),
            bias,
            kernel,
        }
    }

    /// Which side of the border the sample is on, and how far: above 0 on that of the first label;
    /// `getSupportVectorScore` in hyway/core.
    #[must_use]
    pub fn score(&self, sample: &[f64]) -> f64 {
        self.vectors.iter().fold(self.bias, |sum, vector| {
            sum + vector.weight * (self.kernel)(&vector.sample, sample)
        })
    }

    /// The label of the side of the border that the sample is on; `getSupportVectorPrediction` in
    /// hyway/core.
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        let [label, other_label] = &self.labels;
        if self.score(sample) >= 0.0 {
            label
        } else {
            other_label
        }
    }
}
