use super::GridPoint;

/// The item at `point` of `rows`.
///
/// # Panics
/// When the point is outside the rows.
#[must_use]
pub fn grid_item<T: Copy>(rows: &[Vec<T>], point: GridPoint) -> T {
    let index = |place: i32| usize::try_from(place).expect("the point is inside the grid");
    rows[index(point.y)][index(point.x)]
}
