use super::{average_path_length, IsolationForestOptions, IsolationTree};
use crate::assertions::assert_at_least;
use crate::data_structures::arrays::{random_item, random_subset};
use crate::machine_learning::feature_count;
use crate::math::random::Rng;
use crate::math::statistics::mean;

/// Isolation trees grown on random subsets of `sample_size` samples; they score how unusual a sample is.
#[derive(Clone, Debug, PartialEq)]
pub struct IsolationForest {
    /// The trees, in the order they were grown.
    pub trees: Vec<IsolationTree>,
    /// Samples each tree was grown on.
    pub sample_size: usize,
}

impl IsolationForest {
    /// An isolation forest; `getIsolationForest` in hyway/core. `tree_count` trees, each grown on
    /// a random subset of the samples (drawn without replacement) by splitting on a random feature
    /// at a random value between its smallest and largest, until a node holds one sample, its
    /// samples are all alike, or it reaches `max_depth`. Children grow at-or-below first.
    ///
    /// # Panics
    /// When the samples are unusable (see [`feature_count`]), fewer than 2
    /// ("samples must have at least 2 items"), or `tree_count` is below 1 or `sample_size` below 2,
    /// with the messages of hyway/core.
    pub fn new(samples: &[Vec<f64>], options: IsolationForestOptions, rng: &mut impl Rng) -> Self {
        let total_features = feature_count(samples);
        assert_at_least(options.tree_count, 1, "tree count");
        assert_at_least(options.sample_size, 2, "sample size");
        assert!(samples.len() >= 2, "samples must have at least 2 items");
        let sample_size = options.sample_size.min(samples.len());
        let mut growth = Growth {
            samples,
            features: (0..total_features).collect(),
            max_depth: options
                .max_depth
                .unwrap_or_else(|| ceiling_log2(sample_size)),
            rng,
        };
        let indices: Vec<usize> = (0..samples.len()).collect();
        let trees = (0..options.tree_count)
            .map(|_| {
                let subset = random_subset(&indices, sample_size, growth.rng);
                growth.grow(&subset, 0)
            })
            .collect();
        Self { trees, sample_size }
    }

    /// How unusual the sample is, in (0, 1]: 2 ^ (-mean path length / average path length of the
    /// sample size). Near 1 is an anomaly, 0.5 or below is ordinary. `getAnomalyScore` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    pub fn anomaly_score(&self, sample: &[f64]) -> f64 {
        let path_lengths: Vec<f64> = self
            .trees
            .iter()
            .map(|tree| tree.path_length(sample))
            .collect();
        2f64.powf(-mean(&path_lengths) / average_path_length(self.sample_size))
    }
}

/// The smallest depth whose power of two reaches `size`.
fn ceiling_log2(size: usize) -> usize {
    let mut depth = 0;
    while 1usize << depth < size {
        depth += 1;
    }
    depth
}

/// Everything a node needs to decide whether and where to split.
struct Growth<'a, 'r, R> {
    samples: &'a [Vec<f64>],
    features: Vec<usize>,
    max_depth: usize,
    rng: &'r mut R,
}

impl<R: Rng> Growth<'_, '_, R> {
    /// The subtree for the samples at `indices`, `depth` splits below the root.
    fn grow(&mut self, indices: &[usize], depth: usize) -> IsolationTree {
        let leaf = IsolationTree::Leaf {
            size: indices.len(),
        };
        if depth >= self.max_depth || indices.len() <= 1 {
            return leaf;
        }
        let ranges: Vec<(f64, f64)> = self
            .features
            .iter()
            .map(|&feature| self.range(indices, feature))
            .collect();
        let spread: Vec<usize> = self
            .features
            .iter()
            .copied()
            .filter(|&feature| ranges[feature].0 < ranges[feature].1)
            .collect();
        let Some(&feature) = random_item(&spread, self.rng) else {
            return leaf;
        };
        let (min, max) = ranges[feature];
        let threshold = min + self.rng.next_f64() * (max - min);
        let (at_or_below, above): (Vec<usize>, Vec<usize>) = indices
            .iter()
            .partition(|&&index| self.samples[index][feature] <= threshold);
        IsolationTree::Split {
            feature,
            threshold,
            at_or_below: Box::new(self.grow(&at_or_below, depth + 1)),
            above: Box::new(self.grow(&above, depth + 1)),
        }
    }

    /// Smallest and largest value of `feature` among the samples at `indices`, which are never empty here.
    fn range(&self, indices: &[usize], feature: usize) -> (f64, f64) {
        indices
            .iter()
            .fold((f64::INFINITY, f64::NEG_INFINITY), |(min, max), &index| {
                let value = self.samples[index][feature];
                (min.min(value), max.max(value))
            })
    }
}
