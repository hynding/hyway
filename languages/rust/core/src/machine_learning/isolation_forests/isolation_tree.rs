use super::average_path_length;

/// A tree of random splits; samples that end up in a leaf after few splits are easy to isolate.
#[derive(Clone, Debug, PartialEq)]
pub enum IsolationTree {
    /// A node that stopped splitting.
    Leaf {
        /// Training samples that reached this leaf.
        size: usize,
    },
    /// A node that sends a sample down `at_or_below` when its `feature` is at most `threshold`, else down `above`.
    Split {
        /// Index of the feature compared.
        feature: usize,
        /// The largest value that goes down `at_or_below`.
        threshold: f64,
        /// The subtree for values at or below the threshold.
        at_or_below: Box<IsolationTree>,
        /// The subtree for values above the threshold.
        above: Box<IsolationTree>,
    },
}

impl IsolationTree {
    /// Splits from the root to the leaf the sample lands in, plus the average path length of that
    /// leaf's size; `getPathLength` in hyway/core.
    ///
    /// # Panics
    /// When a split's feature is missing from the sample, with "sample has too few features".
    #[must_use]
    #[expect(
        clippy::cast_precision_loss,
        reason = "adds the depth as a float like getPathLength in hyway/core"
    )]
    pub fn path_length(&self, sample: &[f64]) -> f64 {
        let (depth, size) = self.leaf(sample);
        depth as f64 + average_path_length(size)
    }

    /// The depth and size of the leaf the sample lands in.
    fn leaf(&self, sample: &[f64]) -> (usize, usize) {
        match self {
            Self::Leaf { size } => (0, *size),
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
                let (depth, size) = child.leaf(sample);
                (depth + 1, size)
            }
        }
    }
}
