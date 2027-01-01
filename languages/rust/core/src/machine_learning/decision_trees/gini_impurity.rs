use super::share_impurity::share_impurity;
use crate::math::count_as_number;

/// Gini impurity of the labels: the chance that two labels drawn with replacement differ.
/// 0 when every label is the same (or there are none). Counts are summed in order of first appearance.
#[must_use]
pub fn gini_impurity<L: PartialEq>(labels: &[L]) -> f64 {
    let mut counts: Vec<(&L, f64)> = Vec::new();
    for label in labels {
        match counts.iter_mut().find(|(seen, _)| *seen == label) {
            Some((_, count)) => *count += 1.0,
            None => counts.push((label, 1.0)),
        }
    }
    let amounts = counts.iter().map(|&(_, count)| count);
    share_impurity(amounts, count_as_number(labels.len()))
}
