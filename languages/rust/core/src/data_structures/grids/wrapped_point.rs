use super::GridPoint;

/// Wraps a point around the grid edges (torus).
#[must_use]
pub fn wrapped_point(point: GridPoint, width: i32, height: i32) -> GridPoint {
    GridPoint {
        x: point.x.rem_euclid(width),
        y: point.y.rem_euclid(height),
    }
}
