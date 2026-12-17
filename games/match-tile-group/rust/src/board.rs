#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "board sides are at most MAX_BOARD_LENGTH and on-board points are never negative"
)]

use hyway_core::data_structures::grids::{is_point_in_grid, GridPoint};

use crate::Tile;

/// A board's tiles, row-major; `None` marks a cleared cell while a move settles.
#[derive(Clone, Debug)]
pub struct Board {
    pub width: usize,
    pub height: usize,
    pub tiles: Vec<Option<Tile>>,
}

pub fn tile_index(point: GridPoint, width: usize) -> usize {
    point.y as usize * width + point.x as usize
}

pub fn is_on_board(point: GridPoint, width: usize, height: usize) -> bool {
    is_point_in_grid(point, width as i32, height as i32)
}

/// True for two cells that share an edge.
pub fn is_neighbour(a: GridPoint, b: GridPoint) -> bool {
    (a.x - b.x).abs() + (a.y - b.y).abs() == 1
}

impl Board {
    pub fn from_tiles(width: usize, height: usize, tiles: &[Tile]) -> Self {
        Self {
            width,
            height,
            tiles: tiles.iter().copied().map(Some).collect(),
        }
    }

    pub fn swap(&mut self, a: GridPoint, b: GridPoint) {
        self.tiles
            .swap(tile_index(a, self.width), tile_index(b, self.width));
    }

    pub fn clear(&mut self, cells: &[GridPoint]) {
        for &cell in cells {
            self.tiles[tile_index(cell, self.width)] = None;
        }
    }

    /// The tiles once every cell is filled again.
    ///
    /// # Panics
    /// If a cell is still empty.
    pub fn full_tiles(&self) -> Vec<Tile> {
        self.tiles
            .iter()
            .map(|tile| tile.expect("a settled board has no empty cells"))
            .collect()
    }
}
