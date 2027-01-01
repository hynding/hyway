use super::{LinearModel, LogisticRegressionOptions};
use crate::assertions::assert_between;
use crate::data_structures::arrays::highest_index;
use crate::machine_learning::{label_indices, TrainingSet};
use crate::math::count_as_number;
use crate::math::linear_algebra::dot_product;
use crate::math::statistics::softmax;
use crate::optimization::descent::{gradient_descent, DescentProblem};

/// A linear model per label; the higher what it makes of a sample, the likelier its label.
#[derive(Clone, Debug, PartialEq)]
pub struct LogisticRegression<L> {
    /// In order of first appearance in the training set.
    pub labels: Vec<L>,
    /// The model of each label, in the same order.
    pub models: Vec<LinearModel>,
}

impl<L: Clone + PartialEq> LogisticRegression<L> {
    /// Logistic regression for two labels or more (softmax regression): the chances that fit the
    /// labels of the training set best, found by gradient descent from no weights at all;
    /// `getLogisticRegression` in hyway/core. Features of much the same size are learnt soonest.
    ///
    /// # Panics
    /// When the training set is unusable, the penalty is below 0 ("penalty must be between 0 and
    /// Infinity"), or the descent's options are, see [`gradient_descent`].
    #[must_use]
    pub fn new(training_set: TrainingSet<'_, L>, options: LogisticRegressionOptions) -> Self {
        let row_length = training_set.feature_count() + 1;
        assert_between(options.penalty, (0.0, f64::INFINITY), "penalty");
        let (labels, places) = label_indices(training_set.labels);
        let slope = Slope {
            samples: training_set.samples,
            places: &places,
            penalty: options.penalty,
            row_length,
        };
        let problem = DescentProblem {
            start: &vec![0.0; labels.len() * row_length],
            gradient: |point: &[f64]| slope.at(point),
        };
        let found = gradient_descent(&problem, options.descent);
        let models = found.point.chunks(row_length).map(|row| LinearModel {
            bias: row[0],
            weights: row[1..].to_vec(),
        });
        Self {
            labels,
            models: models.collect(),
        }
    }
}

impl<L> LogisticRegression<L> {
    /// How likely each label is for the sample, in the order of `labels`;
    /// `getLogisticProbabilities` in hyway/core.
    ///
    /// # Panics
    /// When the sample does not have a feature per weight, with "vectors must have the same length".
    #[must_use]
    pub fn probabilities(&self, sample: &[f64]) -> Vec<f64> {
        let models = self.models.iter();
        let scores: Vec<f64> = models.map(|model| model.prediction(sample)).collect();
        softmax(&scores)
    }

    /// The likeliest label for the sample, the first of equally likely ones;
    /// `getLogisticPrediction` in hyway/core.
    ///
    /// # Panics
    /// As [`LogisticRegression::probabilities`] does.
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        let likeliest = highest_index(&self.probabilities(sample));
        &self.labels[likeliest.expect("a training set has a label")]
    }
}

/// How much worse models fit the labels when one of their numbers rises. A point has a row per
/// label: the bias, then the weights.
struct Slope<'a> {
    samples: &'a [Vec<f64>],
    /// The place of each sample's label.
    places: &'a [usize],
    penalty: f64,
    row_length: usize,
}

impl Slope<'_> {
    fn at(&self, point: &[f64]) -> Vec<f64> {
        let mut gradient: Vec<f64> = point.iter().map(|value| self.penalty * value).collect();
        for bias in gradient.iter_mut().step_by(self.row_length) {
            *bias = 0.0;
        }
        for (sample, &place) in self.samples.iter().zip(self.places) {
            let rows = point.chunks(self.row_length);
            let scores: Vec<f64> = rows
                .map(|row| dot_product(&row[1..], sample) + row[0])
                .collect();
            let mut errors = softmax(&scores);
            errors[place] -= 1.0;
            // Each sample counts for its share of the training set.
            for error in &mut errors {
                *error /= count_as_number(self.samples.len());
            }
            add_errors(&mut gradient, &errors, sample);
        }
        gradient
    }
}

/// Adds what one sample's error on each label tells.
fn add_errors(gradient: &mut [f64], errors: &[f64], sample: &[f64]) {
    for (row, error) in gradient.chunks_mut(sample.len() + 1).zip(errors) {
        row[0] += error;
        for (slope, input) in row[1..].iter_mut().zip(sample) {
            *slope += error * input;
        }
    }
}
