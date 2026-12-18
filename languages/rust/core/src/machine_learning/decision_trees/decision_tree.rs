use super::best_split::BestSplit;
use super::{gini_impurity, DecisionTreeOptions, TrainingSet};
use crate::data_structures::arrays::{most_frequent_index, random_subset};
use crate::machine_learning::feature_count;
use crate::math::random::Rng;

/// A classification tree: splits on one feature at a time until a leaf names the label.
#[derive(Clone, Debug, PartialEq)]
pub enum DecisionTree<L> {
    /// A node that predicts one label.
    Leaf {
        /// The predicted label.
        label: L,
    },
    /// A node that sends a sample down `at_or_below` when its `feature` is at most `threshold`, else down `above`.
    Split {
        /// Index of the feature compared.
        feature: usize,
        /// The largest value that goes down `at_or_below`.
        threshold: f64,
        /// The subtree for values at or below the threshold.
        at_or_below: Box<DecisionTree<L>>,
        /// The subtree for values above the threshold.
        above: Box<DecisionTree<L>>,
    },
}

impl<L: Clone + PartialEq> DecisionTree<L> {
    /// A classification tree grown on the training set (CART with Gini impurity); `getDecisionTree`
    /// in hyway/core. Each split tries `feature_count` features drawn with `rng` (all of them by
    /// default, which draws nothing); a node becomes a leaf with its most frequent label when it is
    /// pure, at `max_depth`, below `min_samples_split` samples, or when no split lowers its
    /// impurity. Children grow at-or-below first.
    ///
    /// # Panics
    /// When the samples are unusable (see [`feature_count`]), the labels' length differs
    /// ("samples and labels must have the same length"), `min_samples_split` is below 2, or
    /// `feature_count` is not between 1 and the number of features, with the same messages as
    /// hyway/core.
    pub fn new(
        training_set: TrainingSet<'_, L>,
        options: DecisionTreeOptions,
        rng: &mut impl Rng,
    ) -> Self {
        let total_features = feature_count(training_set.samples);
        assert!(
            training_set.labels.len() == training_set.samples.len(),
            "samples and labels must have the same length"
        );
        let count = options.split_feature_count(total_features);
        let mut growth = Growth {
            training_set,
            options,
            features: (0..total_features).collect(),
            feature_count: count,
            rng,
        };
        let indices: Vec<usize> = (0..training_set.samples.len()).collect();
        growth.grow(&indices, 0)
    }

    /// The label the tree predicts for the sample; `getDecisionTreePrediction` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn prediction(&self, sample: &[f64]) -> &L {
        match self {
            Self::Leaf { label } => label,
            Self::Split {
                feature,
                threshold,
                at_or_below,
                above,
            } => {
                let value = sample.get(*feature).expect("sample has too few features");
                let child = if value <= threshold {
                    at_or_below
                } else {
                    above
                };
                child.prediction(sample)
            }
        }
    }
}

/// Everything a node needs to decide whether and where to split.
struct Growth<'a, 'r, L, R> {
    training_set: TrainingSet<'a, L>,
    options: DecisionTreeOptions,
    features: Vec<usize>,
    feature_count: usize,
    rng: &'r mut R,
}

impl<L: Clone + PartialEq, R: Rng> Growth<'_, '_, L, R> {
    /// The subtree for the samples at `indices`, `depth` splits below the root.
    fn grow(&mut self, indices: &[usize], depth: usize) -> DecisionTree<L> {
        let labels: Vec<&L> = indices
            .iter()
            .map(|&index| &self.training_set.labels[index])
            .collect();
        let majority = most_frequent_index(&labels).expect("a node always holds a sample");
        let leaf = DecisionTree::Leaf {
            label: labels[majority].clone(),
        };
        let impurity = gini_impurity(&labels);
        if depth >= self.options.max_depth
            || indices.len() < self.options.min_samples_split
            || impurity == 0.0
        {
            return leaf;
        }
        let features = self.split_features();
        let Some(split) = BestSplit::find(self.training_set, indices, &features)
            .filter(|split| split.impurity < impurity)
        else {
            return leaf;
        };
        let (at_or_below, above): (Vec<usize>, Vec<usize>) = indices.iter().partition(|&&index| {
            self.training_set.samples[index][split.feature] <= split.threshold
        });
        DecisionTree::Split {
            feature: split.feature,
            threshold: split.threshold,
            at_or_below: Box::new(self.grow(&at_or_below, depth + 1)),
            above: Box::new(self.grow(&above, depth + 1)),
        }
    }

    /// The features one split tries: all of them in order, or a random subset sorted ascending.
    fn split_features(&mut self) -> Vec<usize> {
        if self.feature_count == self.features.len() {
            return self.features.clone();
        }
        let mut subset = random_subset(&self.features, self.feature_count, self.rng);
        subset.sort_unstable();
        subset
    }
}
