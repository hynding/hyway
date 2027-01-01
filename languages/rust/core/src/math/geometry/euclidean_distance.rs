use super::squared_distance;

/// The straight-line distance between two points of any number of dimensions, each a list of its
/// coordinates; `getEuclideanDistance` in hyway/core.
///
/// # Panics
/// When the points have different numbers of coordinates, with "points must have the same number
/// of coordinates".
#[must_use]
pub fn euclidean_distance(point: &[f64], other_point: &[f64]) -> f64 {
    squared_distance(point, other_point).sqrt()
}
