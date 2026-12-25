use super::{stepped_point, GridPoint};
use crate::math::geometry::Direction;

/// The points passed going from `from` in `direction` for as long as they are open, without `from`
/// itself; empty when the first one is not open. `is_open` must end the path, at the grid's edge at
/// the latest.
pub fn open_path(
    from: GridPoint,
    direction: Direction,
    is_open: impl Fn(GridPoint) -> bool,
) -> Vec<GridPoint> {
    std::iter::successors(Some(stepped_point(from, direction)), |&point| {
        Some(stepped_point(point, direction))
    })
    .take_while(|&point| is_open(point))
    .collect()
}
