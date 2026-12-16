use super::GridPoint;
use crate::math::geometry::Direction;

/// The neighbour of `point` one step in `direction`.
#[must_use]
pub fn stepped_point(point: GridPoint, direction: Direction) -> GridPoint {
    let (dx, dy) = direction.delta();
    GridPoint {
        x: point.x + dx,
        y: point.y + dy,
    }
}
