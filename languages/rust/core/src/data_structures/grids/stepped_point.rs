use super::GridPoint;
use crate::math::geometry::Direction;

pub fn stepped_point(point: GridPoint, direction: Direction) -> GridPoint {
    let (dx, dy) = direction.delta();
    GridPoint { x: point.x + dx, y: point.y + dy }
}
