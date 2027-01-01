/// The square of the straight-line distance between two points of any number of dimensions. It takes
/// no root, so it is the one to compare distances by; `getSquaredDistance` in hyway/core.
///
/// # Panics
/// When the points have different numbers of coordinates, with "points must have the same number
/// of coordinates".
#[must_use]
pub fn squared_distance(point: &[f64], other_point: &[f64]) -> f64 {
    assert!(
        point.len() == other_point.len(),
        "points must have the same number of coordinates"
    );
    let pairs = point.iter().zip(other_point);
    pairs.fold(0.0, |sum, (coordinate, other)| {
        sum + (coordinate - other) * (coordinate - other)
    })
}
