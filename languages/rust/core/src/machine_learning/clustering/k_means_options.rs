/// The most times the centers move, unless the options say otherwise.
const DEFAULT_MAX_ROUNDS: usize = 100;

/// How k-means groups samples.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct KMeansOptions {
    /// How many clusters to make.
    pub cluster_count: usize,
    /// The most times the centers move. Default 100.
    pub max_rounds: usize,
}

impl KMeansOptions {
    /// The defaults for a number of clusters.
    #[must_use]
    pub fn new(cluster_count: usize) -> Self {
        Self {
            cluster_count,
            max_rounds: DEFAULT_MAX_ROUNDS,
        }
    }
}
