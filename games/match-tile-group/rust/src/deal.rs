use hyway_core::data_structures::arrays::random_item;
use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::random::Rng;

use crate::board::{tile_index, Board};
use crate::constants::MAX_DEAL_ATTEMPTS;
use crate::matching::has_matching_swap;
use crate::{Options, Tile};

pub struct Deal {
    pub tiles: Vec<Tile>,
    /// False when no board with a matching swap turned up in `MAX_DEAL_ATTEMPTS` tries.
    pub is_playable: bool,
}

const LEFTWARD: GridPoint = GridPoint { x: -1, y: 0 };
const UPWARD: GridPoint = GridPoint { x: 0, y: -1 };

/// The `count` cells next to `point`, stepping away from it by `step`; some may be off the board.
fn cells_before(point: GridPoint, step: GridPoint, count: usize) -> Vec<GridPoint> {
    (1..=count as i32).map(|i| GridPoint { x: point.x + step.x * i, y: point.y + step.y * i }).collect()
}

/// The tile that fills every one of the cells, or `None` if they differ or leave the board.
fn repeated_tile(tiles: &[Tile], width: usize, cells: &[GridPoint]) -> Option<Tile> {
    if cells.iter().any(|cell| cell.x < 0 || cell.y < 0) {
        return None;
    }
    let first = tiles[tile_index(*cells.first()?, width)];
    cells.iter().all(|&cell| tiles[tile_index(cell, width)] == first).then_some(first)
}

/// Kinds that would not line up a match at `point` with the tiles already dealt above and to its left.
fn safe_tiles(tiles: &[Tile], point: GridPoint, options: &Options) -> Vec<Tile> {
    let before = options.match_size - 1;
    let unsafe_tiles: Vec<Option<Tile>> =
        [LEFTWARD, UPWARD].iter().map(|&step| repeated_tile(tiles, options.width, &cells_before(point, step, before))).collect();
    (0..options.tile_kinds as Tile).filter(|&tile| !unsafe_tiles.contains(&Some(tile))).collect()
}

/// A full board with no matches, filled row by row.
fn dealt_tiles(options: &Options, rng: &mut impl Rng) -> Vec<Tile> {
    let mut tiles = Vec::with_capacity(options.width * options.height);
    for y in 0..options.height as i32 {
        for x in 0..options.width as i32 {
            let safe = safe_tiles(&tiles, GridPoint { x, y }, options);
            let tile = *random_item(&safe, rng).expect("at least three tile kinds leave a safe tile for every cell");
            tiles.push(tile);
        }
    }
    tiles
}

/// Deals boards until one has a swap that makes a match, up to `MAX_DEAL_ATTEMPTS`.
pub fn deal(options: &Options, rng: &mut impl Rng) -> Deal {
    let mut tiles = Vec::new();
    for _ in 0..MAX_DEAL_ATTEMPTS {
        tiles = dealt_tiles(options, rng);
        if has_matching_swap(&Board::from_tiles(options.width, options.height, &tiles), options.match_size) {
            return Deal { tiles, is_playable: true };
        }
    }
    Deal { tiles, is_playable: false }
}
