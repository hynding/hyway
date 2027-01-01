use super::variance_criterion::VarianceCriterion;
use super::{DecisionTree, DecisionTreeOptions, Growth, TrainingSet};
use crate::math::random::Rng;

/// A tree that predicts a number: each split leaves the numbers on its two sides as close together
/// as can be, and a leaf has the mean of its own. Otherwise it grows as [`DecisionTree::new`] does;
/// `getRegressionTree` in hyway/core.
///
/// # Panics
/// When the training set or the options are unusable, see [`DecisionTree::new`].
pub fn regression_tree(
    training_set: TrainingSet<'_, f64>,
    options: DecisionTreeOptions,
    rng: &mut impl Rng,
) -> DecisionTree<f64> {
    training_set.feature_count();
    let criterion = VarianceCriterion {
        labels: training_set.labels,
    };
    Growth::new((training_set.samples, &criterion), options, rng).tree()
}
