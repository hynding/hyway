use super::{gini_impurity, TrainingSet};

/// A candidate split: the feature, its threshold and the weighted Gini impurity it leaves.
#[derive(Clone, Copy, Debug)]
pub(crate) struct BestSplit {
    pub feature: usize,
    pub threshold: f64,
    pub impurity: f64,
}

impl BestSplit {
    /// The split of the samples at `indices` with the lowest weighted Gini impurity, trying each of
    /// `features` in order and each midpoint between neighbouring distinct values. The first best
    /// split found wins a tie. `None` when no feature has two distinct values.
    pub(crate) fn find<L: PartialEq>(
        training_set: TrainingSet<'_, L>,
        indices: &[usize],
        features: &[usize],
    ) -> Option<Self> {
        features
            .iter()
            .flat_map(|&feature| candidates(training_set, indices, feature))
            .fold(None, |best: Option<Self>, candidate| match best {
                Some(found) if found.impurity <= candidate.impurity => Some(found),
                _ => Some(candidate),
            })
    }
}

/// Every split on `feature` at a midpoint between neighbouring distinct values, smallest first.
fn candidates<L: PartialEq>(
    training_set: TrainingSet<'_, L>,
    indices: &[usize],
    feature: usize,
) -> Vec<BestSplit> {
    let values: Vec<f64> = indices
        .iter()
        .map(|&index| training_set.samples[index][feature])
        .collect();
    let mut distinct = values.clone();
    distinct.sort_by(f64::total_cmp);
    distinct.dedup();
    distinct
        .windows(2)
        .map(|pair| {
            let threshold = f64::midpoint(pair[0], pair[1]);
            let impurity = split_impurity(training_set.labels, indices, |position| {
                values[position] <= threshold
            });
            BestSplit {
                feature,
                threshold,
                impurity,
            }
        })
        .collect()
}

/// Weighted Gini impurity of the two sides that `is_at_or_below` (given a position in `indices`) splits.
#[expect(
    clippy::cast_precision_loss,
    reason = "weights by counts as floats like getBestSplit in hyway/core"
)]
fn split_impurity<L: PartialEq>(
    labels: &[L],
    indices: &[usize],
    is_at_or_below: impl Fn(usize) -> bool,
) -> f64 {
    let mut at_or_below = Vec::new();
    let mut above = Vec::new();
    for (position, &index) in indices.iter().enumerate() {
        if is_at_or_below(position) {
            at_or_below.push(&labels[index]);
        } else {
            above.push(&labels[index]);
        }
    }
    (at_or_below.len() as f64 * gini_impurity(&at_or_below)
        + above.len() as f64 * gini_impurity(&above))
        / indices.len() as f64
}
