/// The distinct labels in order of first appearance, and the place among them of each label;
/// `getLabelIndices` in hyway/core.
pub(crate) fn label_indices<L: Clone + PartialEq>(labels: &[L]) -> (Vec<L>, Vec<usize>) {
    let mut distinct: Vec<L> = Vec::new();
    let mut indices = Vec::with_capacity(labels.len());
    for label in labels {
        let place = distinct.iter().position(|seen| seen == label);
        indices.push(place.unwrap_or(distinct.len()));
        if place.is_none() {
            distinct.push(label.clone());
        }
    }
    (distinct, indices)
}
