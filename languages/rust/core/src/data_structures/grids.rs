use crate::math::geometry::Direction;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct GridPoint {
    pub x: i32,
    pub y: i32,
}

pub fn stepped_point(point: GridPoint, direction: Direction) -> GridPoint {
    let (dx, dy) = direction.delta();
    GridPoint { x: point.x + dx, y: point.y + dy }
}

pub fn is_point_in_grid(point: GridPoint, width: i32, height: i32) -> bool {
    point.x >= 0 && point.y >= 0 && point.x < width && point.y < height
}

/// Wraps a point around the grid edges (torus).
pub fn wrapped_point(point: GridPoint, width: i32, height: i32) -> GridPoint {
    GridPoint { x: point.x.rem_euclid(width), y: point.y.rem_euclid(height) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn step_bounds_and_wrap() {
        let p = stepped_point(GridPoint { x: 0, y: 0 }, Direction::Left);
        assert!(!is_point_in_grid(p, 4, 4));
        assert_eq!(wrapped_point(p, 4, 4), GridPoint { x: 3, y: 0 });
    }
}
