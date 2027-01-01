/// How gradient boosting grows its trees.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct GradientBoostingOptions {
    /// Default 100.
    pub tree_count: usize,
    /// The share of each tree's correction that counts, above 0. Default 0.1.
    pub learning_rate: f64,
    /// Splits from the root of a tree to a leaf. Default 3.
    pub max_depth: usize,
    /// Fewest samples a node needs before it may split. Default 2.
    pub min_samples_split: usize,
}

impl Default for GradientBoostingOptions {
    fn default() -> Self {
        Self {
            tree_count: 100,
            learning_rate: 0.1,
            max_depth: 3,
            min_samples_split: 2,
        }
    }
}
