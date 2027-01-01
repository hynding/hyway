use super::GradientBoostingOptions;
use crate::assertions::{assert_at_least, assert_positive};
use crate::machine_learning::decision_trees::{regression_tree, DecisionTree, DecisionTreeOptions};
use crate::machine_learning::TrainingSet;
use crate::math::random::SeededRng;
use crate::math::statistics::mean;

/// Trees that each put right a share of what those before them got wrong.
#[derive(Clone, Debug, PartialEq)]
pub struct GradientBoosting {
    /// What is predicted before any tree: the mean of the training set's labels.
    pub base: f64,
    /// The share of each tree's correction that counts.
    pub learning_rate: f64,
    /// The trees, in the order they were grown.
    pub trees: Vec<DecisionTree<f64>>,
}

impl GradientBoosting {
    /// Gradient boosting for numbers, with squared error: starts from the mean and grows small
    /// regression trees one after another, each on what is still wrong; `getGradientBoosting` in
    /// hyway/core.
    ///
    /// # Panics
    /// When the training set is unusable, `tree_count` is 0 ("tree count must be a whole number of
    /// at least 1"), the learning rate is not above 0 ("learning rate must be above 0") or the trees'
    /// options are unusable (see [`DecisionTree::new`]).
    #[must_use]
    pub fn new(training_set: TrainingSet<'_, f64>, options: GradientBoostingOptions) -> Self {
        training_set.feature_count();
        assert_at_least(options.tree_count, 1, "tree count");
        assert_positive(options.learning_rate, "learning rate");
        let tree_options = DecisionTreeOptions {
            max_depth: options.max_depth,
            min_samples_split: options.min_samples_split,
            feature_count: None,
        };
        // Every feature is tried at each split, so nothing is drawn.
        let mut rng = SeededRng::new(0);
        let samples = training_set.samples;
        let base = mean(training_set.labels);
        let labels = training_set.labels.iter();
        let mut errors: Vec<f64> = labels.map(|label| label - base).collect();
        let mut trees = Vec::with_capacity(options.tree_count);
        for _ in 0..options.tree_count {
            let wrong = TrainingSet {
                samples,
                labels: &errors,
            };
            let tree = regression_tree(wrong, tree_options, &mut rng);
            for (error, sample) in errors.iter_mut().zip(samples) {
                *error -= options.learning_rate * tree.prediction(sample);
            }
            trees.push(tree);
        }
        Self {
            base,
            learning_rate: options.learning_rate,
            trees,
        }
    }

    /// The base and the counted share of every tree's correction for the sample, added up;
    /// `getGradientBoostingPrediction` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> f64 {
        self.trees.iter().fold(self.base, |sum, tree| {
            sum + self.learning_rate * tree.prediction(sample)
        })
    }
}
