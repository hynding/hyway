use super::GridPoint;

/// Steps from a point to the nearest of `centers`, where a diagonal step counts as one.
///
/// # Panics
/// When there are no centers, with "there must be at least one center".
#[must_use]
pub fn ring_distance(point: GridPoint, centers: &[GridPoint]) -> usize {
    let steps = centers
        .iter()
        .map(|center| center.x.abs_diff(point.x).max(center.y.abs_diff(point.y)));
    let nearest = steps.min().expect("there must be at least one center");
    usize::try_from(nearest).expect("the steps fit in a usize")
}
