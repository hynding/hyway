use super::GridPoint;

/// The rows with the item at each of `points` replaced by the one at its place in `items`.
///
/// # Panics
/// When there are not as many items as points, with "there must be as many items as points", or
/// a point is outside the rows.
#[must_use]
pub fn replaced_grid_items<T: Clone>(
    rows: &[Vec<T>],
    points: &[GridPoint],
    items: &[T],
) -> Vec<Vec<T>> {
    assert!(
        points.len() == items.len(),
        "there must be as many items as points"
    );
    let index = |place: i32| usize::try_from(place).expect("the point is inside the grid");
    let mut replaced = rows.to_vec();
    for (point, item) in points.iter().zip(items) {
        replaced[index(point.y)][index(point.x)] = item.clone();
    }
    replaced
}
