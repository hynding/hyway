use super::RandomForestOptions;
use crate::assertions::assert_at_least;
use crate::data_structures::arrays::{bootstrap_sample, most_frequent_index};
use crate::machine_learning::decision_trees::{DecisionTree, DecisionTreeOptions, TrainingSet};
use crate::machine_learning::feature_count;
use crate::math::random::Rng;

/// Decision trees grown on bootstrap samples of one training set; they vote on each prediction.
#[derive(Clone, Debug, PartialEq)]
pub struct RandomForest<L> {
    /// The trees, in the order they were grown.
    pub trees: Vec<DecisionTree<L>>,
}

impl<L: Clone + PartialEq> RandomForest<L> {
    /// A random forest; `getRandomForest` in hyway/core. `tree_count` decision trees, each grown on
    /// a bootstrap sample of the training set and trying a random subset of the features at each
    /// split. Trees are grown one after another, each drawing its bootstrap sample from `rng`
    /// before it grows.
    ///
    /// # Panics
    /// When the training set or the options are unusable, with the messages of hyway/core (see
    /// [`DecisionTree::new`]); `tree_count` and `sample_size` must be at least 1.
    pub fn new(
        training_set: TrainingSet<'_, L>,
        options: RandomForestOptions,
        rng: &mut impl Rng,
    ) -> Self {
        let total_features = feature_count(training_set.samples);
        assert!(
            training_set.labels.len() == training_set.samples.len(),
            "samples and labels must have the same length"
        );
        let sample_size = options.sample_size.unwrap_or(training_set.samples.len());
        assert_at_least(options.tree_count, 1, "tree count");
        assert_at_least(sample_size, 1, "sample size");
        let tree_options = DecisionTreeOptions {
            max_depth: options.max_depth,
            min_samples_split: options.min_samples_split,
            feature_count: Some(
                options
                    .feature_count
                    .unwrap_or_else(|| total_features.isqrt().max(1)),
            ),
        };
        tree_options.split_feature_count(total_features);
        let indices: Vec<usize> = (0..training_set.samples.len()).collect();
        let trees = (0..options.tree_count)
            .map(|_| {
                let picked = bootstrap_sample(&indices, sample_size, rng);
                let samples: Vec<Vec<f64>> = picked
                    .iter()
                    .map(|&index| training_set.samples[index].clone())
                    .collect();
                let labels: Vec<L> = picked
                    .iter()
                    .map(|&index| training_set.labels[index].clone())
                    .collect();
                let bootstrap_set = TrainingSet {
                    samples: &samples,
                    labels: &labels,
                };
                DecisionTree::new(bootstrap_set, tree_options, rng)
            })
            .collect();
        Self { trees }
    }

    /// Each tree's predicted label for the sample, in tree order; `getRandomForestVotes` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn votes(&self, sample: &[f64]) -> Vec<&L> {
        self.trees
            .iter()
            .map(|tree| tree.prediction(sample))
            .collect()
    }

    /// The label most trees vote for; a tie goes to the tied label the earliest tree voted for.
    /// `getRandomForestPrediction` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        let votes = self.votes(sample);
        let winner = most_frequent_index(&votes).expect("a forest has at least one tree");
        votes[winner]
    }
}
