use super::{DecisionTreeOptions, GiniCriterion, Growth, TrainingSet};
use crate::math::random::Rng;

/// A tree that splits on one feature at a time until a leaf names the label.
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
    /// When the samples are unusable (see [`feature_count`](crate::machine_learning::feature_count)), the labels' length differs
    /// ("samples and labels must have the same length"), `min_samples_split` is below 2, or
    /// `feature_count` is not between 1 and the number of features, with the same messages as
    /// hyway/core.
    pub fn new(
        training_set: TrainingSet<'_, L>,
        options: DecisionTreeOptions,
        rng: &mut impl Rng,
    ) -> Self {
        training_set.feature_count();
        let criterion = GiniCriterion::new(training_set.labels);
        Growth::new((training_set.samples, &criterion), options, rng).tree()
    }
}

impl<L> DecisionTree<L> {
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
