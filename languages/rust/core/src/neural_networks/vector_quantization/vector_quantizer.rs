use super::VectorQuantizationOptions;
use crate::assertions::{assert_at_least, assert_between};
use crate::data_structures::arrays::{random_subset, shuffled_array};
use crate::machine_learning::{label_indices, TrainingSet};
use crate::math::count_as_number;
use crate::math::geometry::{nearest_index, point_between};
use crate::math::random::Rng;

/// A few prototypes that stand for all samples of a training set.
#[derive(Clone, Debug, PartialEq)]
pub struct VectorQuantizer<L> {
    /// What each prototype is like.
    pub samples: Vec<Vec<f64>>,
    /// The label of each prototype.
    pub labels: Vec<L>,
}

impl<L: Clone + PartialEq> VectorQuantizer<L> {
    /// Learning vector quantization: each sample pulls the nearest prototype when it has its label,
    /// and pushes it away when it has not; `getVectorQuantization` in hyway/core.
    ///
    /// # Panics
    /// When the training set is unusable, `prototypes_per_label` is 0 or the learning rate is not
    /// between 0 and 1, with a message that names it.
    pub fn new(
        training_set: TrainingSet<'_, L>,
        options: VectorQuantizationOptions,
        rng: &mut impl Rng,
    ) -> Self {
        training_set.feature_count();
        assert_at_least(options.prototypes_per_label, 1, "prototypes per label");
        assert_between(options.learning_rate, (0.0, 1.0), "learning rate");
        let mut prototypes = Self::first(training_set, options.prototypes_per_label, rng);
        let places: Vec<usize> = (0..training_set.samples.len()).collect();
        let step_count = count_as_number(options.epoch_count * places.len());
        let mut step = 0;
        for _ in 0..options.epoch_count {
            for index in shuffled_array(&places, rng) {
                let share = options.learning_rate * (1.0 - count_as_number(step) / step_count);
                let label = &training_set.labels[index];
                prototypes.learn((&training_set.samples[index], label), share);
                step += 1;
            }
        }
        prototypes
    }

    /// Random samples of each label, in order of its first appearance.
    fn first(training_set: TrainingSet<'_, L>, count: usize, rng: &mut impl Rng) -> Self {
        let (distinct, indices) = label_indices(training_set.labels);
        let mut prototypes = Self {
            samples: Vec::new(),
            labels: Vec::new(),
        };
        for (label_index, label) in distinct.iter().enumerate() {
            let pairs = training_set.samples.iter().zip(&indices);
            let own = pairs.filter(|(_, &index)| index == label_index);
            let own: Vec<&Vec<f64>> = own.map(|(sample, _)| sample).collect();
            for sample in random_subset(&own, count.min(own.len()), rng) {
                prototypes.samples.push(sample.clone());
                prototypes.labels.push(label.clone());
            }
        }
        prototypes
    }

    fn learn(&mut self, (sample, label): (&[f64], &L), share: f64) {
        let Some(nearest) = nearest_index(&self.samples, sample) else {
            return;
        };
        let is_own = self.labels[nearest] == *label;
        let share = if is_own { share } else { -share };
        self.samples[nearest] = point_between(&self.samples[nearest], sample, share);
    }

    /// The prototypes as a training set, so that the nearest neighbour among them tells a label.
    #[must_use]
    pub fn training_set(&self) -> TrainingSet<'_, L> {
        TrainingSet {
            samples: &self.samples,
            labels: &self.labels,
        }
    }
}
