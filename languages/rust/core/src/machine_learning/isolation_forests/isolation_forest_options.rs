/// Trees in the forest, unless the options say otherwise.
const DEFAULT_TREE_COUNT: usize = 100;
/// Samples each tree is grown on, unless the options say otherwise.
const DEFAULT_SAMPLE_SIZE: usize = 256;

/// How many isolation trees to grow and how.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct IsolationForestOptions {
    /// Trees in the forest. Default 100.
    pub tree_count: usize,
    /// Samples each tree is grown on, at most as many as there are. Default 256.
    pub sample_size: usize,
    /// Most splits from the root to a leaf; log2 of the sample size, rounded up, when `None` (the default).
    pub max_depth: Option<usize>,
}

impl Default for IsolationForestOptions {
    fn default() -> Self {
        Self {
            tree_count: DEFAULT_TREE_COUNT,
            sample_size: DEFAULT_SAMPLE_SIZE,
            max_depth: None,
        }
    }
}
