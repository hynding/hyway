/// The point a `share` of the way from one point to another: 0 is at the first, 1 at the other, 2 as
/// far again beyond it, and below 0 away from it; `getPointBetween` in hyway/core.
///
/// # Panics
/// When the points have different numbers of coordinates, with "points must have the same number
/// of coordinates".
#[must_use]
pub fn point_between(point: &[f64], other_point: &[f64], share: f64) -> Vec<f64> {
    assert!(
        point.len() == other_point.len(),
        "points must have the same number of coordinates"
    );
    let pairs = point.iter().zip(other_point);
    pairs
        .map(|(value, other)| value + share * (other - value))
        .collect()
}
