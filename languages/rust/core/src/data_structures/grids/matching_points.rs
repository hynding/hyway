use super::GridPoint;

/// The points of the items in `rows` that match, row by row from the top left.
///
/// # Panics
/// When a side of the grid does not fit in an `i32`, as a point's fields are.
pub fn matching_points<T: Copy>(rows: &[Vec<T>], is_match: impl Fn(T) -> bool) -> Vec<GridPoint> {
    let coordinate = |place: usize| i32::try_from(place).expect("the grid's sides fit in an i32");
    let mut points = Vec::new();
    for (y, row) in rows.iter().enumerate() {
        for (x, &item) in row.iter().enumerate() {
            if is_match(item) {
                points.push(GridPoint {
                    x: coordinate(x),
                    y: coordinate(y),
                });
            }
        }
    }
    points
}
