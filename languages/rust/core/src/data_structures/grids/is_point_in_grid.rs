use super::GridPoint;

pub fn is_point_in_grid(point: GridPoint, width: i32, height: i32) -> bool {
    point.x >= 0 && point.y >= 0 && point.x < width && point.y < height
}
