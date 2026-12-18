use crate::machine_learning::assert_at_least;

/// Most splits from the root to a leaf, unless the options say otherwise.
const DEFAULT_MAX_DEPTH: usize = 10;
/// Fewest samples a node needs before it may split, unless the options say otherwise.
const DEFAULT_MIN_SAMPLES_SPLIT: usize = 2;

/// How far a decision tree grows.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DecisionTreeOptions {
    /// Most splits from the root to a leaf. Default 10.
    pub max_depth: usize,
    /// Fewest samples a node needs before it may split. Default 2.
    pub min_samples_split: usize,
    /// Features drawn at random for each split; every feature when `None` (the default).
    pub feature_count: Option<usize>,
}

impl Default for DecisionTreeOptions {
    fn default() -> Self {
        Self {
            max_depth: DEFAULT_MAX_DEPTH,
            min_samples_split: DEFAULT_MIN_SAMPLES_SPLIT,
            feature_count: None,
        }
    }
}

impl DecisionTreeOptions {
    /// The number of features each split tries, out of `total_features`; `getDecisionTreeSettings`
    /// in hyway/core.
    ///
    /// # Panics
    /// When `min_samples_split` is below 2 or `feature_count` is not between 1 and
    /// `total_features`, with the messages of hyway/core.
    pub(crate) fn split_feature_count(&self, total_features: usize) -> usize {
        assert_at_least(self.min_samples_split, 2, "min samples split");
        let count = self.feature_count.unwrap_or(total_features);
        assert!(
            (1..=total_features).contains(&count),
            "feature count must be between 1 and the number of features"
        );
        count
    }
}
