use super::split_criterion::SplitCriterion;
use super::split_sweep::SplitSweep;

/// What there is to split.
#[derive(Clone, Copy)]
pub(crate) struct Node<'a> {
    pub samples: &'a [Vec<f64>],
    /// The places in `samples` of the node's own.
    pub indices: &'a [usize],
    /// The features to try, in order.
    pub features: &'a [usize],
}

/// A candidate split: the feature, its threshold and the impurity it leaves.
#[derive(Clone, Copy, Debug)]
pub(crate) struct BestSplit {
    pub feature: usize,
    pub threshold: f64,
    pub impurity: f64,
}

impl BestSplit {
    /// The split of the node that leaves the lowest impurity, trying each midpoint between
    /// neighbouring distinct values. The first best split found wins a tie. `None` when no feature
    /// has two distinct values. Sorts once per feature, then goes through the samples once.
    pub(crate) fn find(node: Node<'_>, criterion: &impl SplitCriterion) -> Option<Self> {
        node.features.iter().fold(None, |best, &feature| {
            let found = Self::find_on_feature(node, feature, criterion);
            let candidates = best.into_iter().chain(found);
            candidates.reduce(Self::better)
        })
    }

    fn find_on_feature(
        node: Node<'_>,
        feature: usize,
        criterion: &impl SplitCriterion,
    ) -> Option<Self> {
        let mut sweep = criterion.sweep(node.indices);
        let mut best: Option<Self> = None;
        let mut previous = f64::INFINITY;
        for (index, value) in sorted_values(node, feature) {
            if previous < value {
                let split = Self {
                    feature,
                    threshold: f64::midpoint(previous, value),
                    impurity: sweep.impurity(),
                };
                best = Some(best.map_or(split, |known| known.better(split)));
            }
            sweep.move_below(index);
            previous = value;
        }
        best
    }

    /// The split with the lower impurity, this one when they are equal.
    fn better(self, other: Self) -> Self {
        if other.impurity < self.impurity {
            other
        } else {
            self
        }
    }
}

/// The node's samples and their values of `feature`, the lowest value first.
fn sorted_values(node: Node<'_>, feature: usize) -> Vec<(usize, f64)> {
    let values = node.indices.iter();
    let mut sorted: Vec<(usize, f64)> = values
        .map(|&index| (index, node.samples[index][feature]))
        .collect();
    sorted.sort_by(|(_, value), (_, other)| value.total_cmp(other));
    sorted
}
