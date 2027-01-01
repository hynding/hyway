use crate::data_structures::arrays::highest_index;

/// The best action of each state by a row of action values, or of preferences; the first of equals.
/// `getBestActions` in hyway/core.
#[must_use]
pub fn best_actions(rows: &[Vec<f64>]) -> Vec<usize> {
    let best = rows.iter().map(|row| highest_index(row));
    best.map(|action| action.unwrap_or(0)).collect()
}
