use crate::machine_learning::decision_trees::DecisionTreeOptions;

/// Trees in the forest, unless the options say otherwise.
const DEFAULT_TREE_COUNT: usize = 100;

/// How many trees a random forest grows and how.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct RandomForestOptions {
    /// Trees in the forest. Default 100.
    pub tree_count: usize,
    /// Samples in each tree's bootstrap sample; as many as the training set has when `None` (the default).
    pub sample_size: Option<usize>,
    /// Most splits from the root to a leaf. Default 10.
    pub max_depth: usize,
    /// Fewest samples a node needs before it may split. Default 2.
    pub min_samples_split: usize,
    /// Features drawn at random for each split; the square root of the number of features
    /// (rounded down, at least 1) when `None` (the default).
    pub feature_count: Option<usize>,
}

impl Default for RandomForestOptions {
    fn default() -> Self {
        let tree = DecisionTreeOptions::default();
        Self {
            tree_count: DEFAULT_TREE_COUNT,
            sample_size: None,
            max_depth: tree.max_depth,
            min_samples_split: tree.min_samples_split,
            feature_count: None,
        }
    }
}
