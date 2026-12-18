/// Gini impurity of the labels: the chance that two labels drawn with replacement differ.
/// 0 when every label is the same (or there are none). Counts are summed in order of first appearance.
#[must_use]
#[expect(
    clippy::cast_precision_loss,
    reason = "divides counts as floats like getGiniImpurity in hyway/core"
)]
pub fn gini_impurity<L: PartialEq>(labels: &[L]) -> f64 {
    if labels.is_empty() {
        return 0.0;
    }
    let mut counts: Vec<(&L, usize)> = Vec::new();
    for label in labels {
        match counts.iter_mut().find(|(seen, _)| *seen == label) {
            Some((_, count)) => *count += 1,
            None => counts.push((label, 1)),
        }
    }
    let sum_of_squares = counts.iter().fold(0.0, |sum, &(_, count)| {
        let share = count as f64 / labels.len() as f64;
        sum + share * share
    });
    1.0 - sum_of_squares
}
