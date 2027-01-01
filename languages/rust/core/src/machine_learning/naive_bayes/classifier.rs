use super::NaiveBayesClass;
use crate::data_structures::arrays::highest_index;
use crate::machine_learning::{label_indices, TrainingSet};
use crate::math::count_as_number;
use crate::math::statistics::softmax;

/// What is usual for the samples of each label, as if its features had nothing to do with one
/// another.
#[derive(Clone, Debug, PartialEq)]
pub struct NaiveBayes<L> {
    /// One class per label, in order of first appearance in the training set.
    pub classes: Vec<NaiveBayesClass<L>>,
}

impl<L: Clone + PartialEq> NaiveBayes<L> {
    /// Gaussian naive Bayes; `getNaiveBayes` in hyway/core.
    ///
    /// # Panics
    /// When the training set is unusable, with the messages of hyway/core.
    #[must_use]
    pub fn new(training_set: TrainingSet<'_, L>) -> Self {
        training_set.feature_count();
        let (labels, places) = label_indices(training_set.labels);
        let mut groups: Vec<Vec<Vec<f64>>> = vec![Vec::new(); labels.len()];
        for (sample, &place) in training_set.samples.iter().zip(&places) {
            groups[place].push(sample.clone());
        }
        let total = count_as_number(places.len());
        let classes = labels.into_iter().zip(&groups).map(|(label, own)| {
            let share = count_as_number(own.len()) / total;
            NaiveBayesClass::new(label, share, own)
        });
        Self {
            classes: classes.collect(),
        }
    }
}

impl<L> NaiveBayes<L> {
    /// How likely each class is for the sample, in the order of the classes;
    /// `getNaiveBayesProbabilities` in hyway/core.
    ///
    /// # Panics
    /// When the sample does not fit, with "sample must have as many features as the training set".
    #[must_use]
    pub fn probabilities(&self, sample: &[f64]) -> Vec<f64> {
        let classes = self.classes.iter();
        let scores: Vec<f64> = classes.map(|known| known.log_likelihood(sample)).collect();
        softmax(&scores)
    }

    /// The label of the likeliest class for the sample, the first of equally likely ones;
    /// `getNaiveBayesPrediction` in hyway/core.
    ///
    /// # Panics
    /// As [`NaiveBayes::probabilities`] does.
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        let likeliest = highest_index(&self.probabilities(sample));
        &self.classes[likeliest.expect("a training set has a label")].label
    }
}
