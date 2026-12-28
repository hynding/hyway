use super::GridPoint;

/// Whether two grid points share an edge.
#[must_use]
pub fn is_grid_neighbour(first: GridPoint, second: GridPoint) -> bool {
    first.x.abs_diff(second.x) + first.y.abs_diff(second.y) == 1
}
