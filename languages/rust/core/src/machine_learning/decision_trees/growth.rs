use super::best_split::{BestSplit, Node};
use super::split_criterion::SplitCriterion;
use super::{DecisionTree, DecisionTreeOptions};
use crate::data_structures::arrays::random_subset;
use crate::math::random::Rng;

/// A tree growing on samples by what a criterion says: everything a node needs to decide whether
/// and where to split.
pub(crate) struct Growth<'a, C, R> {
    samples: &'a [Vec<f64>],
    criterion: &'a C,
    options: DecisionTreeOptions,
    features: Vec<usize>,
    /// How many features each split tries.
    feature_count: usize,
    rng: &'a mut R,
}

impl<'a, C: SplitCriterion, R: Rng> Growth<'a, C, R> {
    /// Ready to grow on samples that all have as many features as the first.
    ///
    /// # Panics
    /// When the options are unusable, see [`DecisionTreeOptions::split_feature_count`].
    pub(crate) fn new(
        (samples, criterion): (&'a [Vec<f64>], &'a C),
        options: DecisionTreeOptions,
        rng: &'a mut R,
    ) -> Self {
        let total_features = samples[0].len();
        Self {
            samples,
            criterion,
            options,
            features: (0..total_features).collect(),
            feature_count: options.split_feature_count(total_features),
            rng,
        }
    }

    /// The whole tree; `getGrownTree` in hyway/core. A node becomes a leaf when its samples are
    /// alike, at `max_depth`, below `min_samples_split` samples, or when no split leaves them less
    /// mixed. Children grow at-or-below first.
    pub(crate) fn tree(&mut self) -> DecisionTree<C::Label> {
        let indices: Vec<usize> = (0..self.samples.len()).collect();
        self.grow(&indices, 0)
    }

    /// The subtree for the samples at `indices`, `depth` splits below the root.
    fn grow(&mut self, indices: &[usize], depth: usize) -> DecisionTree<C::Label> {
        let Some(split) = self.split(indices, depth) else {
            let label = self.criterion.label(indices);
            return DecisionTree::Leaf { label };
        };
        let (at_or_below, above): (Vec<usize>, Vec<usize>) = indices
            .iter()
            .partition(|&&index| self.samples[index][split.feature] <= split.threshold);
        DecisionTree::Split {
            feature: split.feature,
            threshold: split.threshold,
            at_or_below: Box::new(self.grow(&at_or_below, depth + 1)),
            above: Box::new(self.grow(&above, depth + 1)),
        }
    }

    /// Where the node splits, or `None` when it is a leaf.
    fn split(&mut self, indices: &[usize], depth: usize) -> Option<BestSplit> {
        if depth >= self.options.max_depth || indices.len() < self.options.min_samples_split {
            return None;
        }
        let impurity = self.criterion.impurity(indices);
        if impurity == 0.0 {
            return None;
        }
        let node = Node {
            samples: self.samples,
            indices,
            features: &self.split_features(),
        };
        BestSplit::find(node, self.criterion).filter(|split| split.impurity < impurity)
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
