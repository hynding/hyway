/// The straight-line distance between two points of any number of dimensions, each a list of its
/// coordinates; `getEuclideanDistance` in hyway/core.
///
/// # Panics
/// When the points have different numbers of coordinates, with "points must have the same number
/// of coordinates".
#[must_use]
pub fn euclidean_distance(point: &[f64], other_point: &[f64]) -> f64 {
    assert!(
        point.len() == other_point.len(),
        "points must have the same number of coordinates"
    );
    let total: f64 = point
        .iter()
        .zip(other_point)
        .map(|(coordinate, other)| (coordinate - other) * (coordinate - other))
        .sum();
    total.sqrt()
}
