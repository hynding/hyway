/// How `AdaBoost` grows its trees.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct AdaBoostOptions {
    /// The most trees to grow. Default 50.
    pub tree_count: usize,
    /// Splits from the root of a tree to a leaf. Default 1.
    pub max_depth: usize,
}

impl Default for AdaBoostOptions {
    fn default() -> Self {
        Self {
            tree_count: 50,
            max_depth: 1,
        }
    }
}
