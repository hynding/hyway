use super::squared_distance;

/// The index of the point nearest to `point`, the first of equals, or `None` when there are none;
/// `getNearestIndex` in hyway/core.
///
/// # Panics
/// When the points have different numbers of coordinates, with "points must have the same number
/// of coordinates".
#[must_use]
pub fn nearest_index(points: &[Vec<f64>], point: &[f64]) -> Option<usize> {
    let mut nearest: Option<(usize, f64)> = None;
    for (index, other) in points.iter().enumerate() {
        let distance = squared_distance(other, point);
        if nearest.is_none_or(|(_, least)| distance < least) {
            nearest = Some((index, distance));
        }
    }
    nearest.map(|(index, _)| index)
}
