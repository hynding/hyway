use super::GridPoint;

/// Whether `point` lies inside a `width` by `height` grid whose corner is at 0,0.
#[must_use]
pub fn is_point_in_grid(point: GridPoint, width: i32, height: i32) -> bool {
    point.x >= 0 && point.y >= 0 && point.x < width && point.y < height
}
