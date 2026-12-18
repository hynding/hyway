#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "board sides are at most MAX_BOARD_LENGTH and on-board points are never negative"
)]

use hyway_core::data_structures::grids::{is_point_in_grid, stepped_point, GridPoint};
use hyway_core::math::geometry::Direction;

use crate::Level;

/// The row-major index of a cell, `y * width + x`.
pub fn cell_index(point: GridPoint, width: usize) -> usize {
    point.y as usize * width + point.x as usize
}

/// The cell at a row-major index.
pub fn cell_at(index: usize, width: usize) -> GridPoint {
    GridPoint {
        x: (index % width) as i32,
        y: (index / width) as i32,
    }
}

fn is_ice(level: &Level, point: GridPoint) -> bool {
    is_point_in_grid(point, level.width as i32, level.height as i32)
        && !level.rocks.contains(&point)
}

/// The cells a piece passes on a slide from `from`, ending where it stops: before a rock or at the
/// edge. Gems never stop it. Empty when the first cell is already blocked.
pub fn slide_path(level: &Level, from: GridPoint, direction: Direction) -> Vec<GridPoint> {
    let mut path = Vec::new();
    let mut next = stepped_point(from, direction);
    while is_ice(level, next) {
        path.push(next);
        next = stepped_point(next, direction);
    }
    path
}
