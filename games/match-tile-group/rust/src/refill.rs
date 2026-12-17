#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "tile kinds are at most MAX_TILE_KINDS and board sides at most MAX_BOARD_LENGTH"
)]

use hyway_core::math::random::{random_integer, Rng};

use crate::board::{tile_index, Board};
use crate::lanes::{board_lanes, lane_point};
use crate::{Drop, Lane, Options, Tile};

/// A board part-way through a move, with each lane's next tile.
pub struct Settling {
    pub board: Board,
    pub incoming: Vec<Tile>,
}

/// A random tile kind.
pub fn random_tile(tile_kinds: usize, rng: &mut impl Rng) -> Tile {
    random_integer(0, tile_kinds as i64 - 1, rng) as Tile
}

/// One incoming tile for each lane, in lane order.
pub fn incoming_tiles(lanes: &[Lane], tile_kinds: usize, rng: &mut impl Rng) -> Vec<Tile> {
    lanes.iter().map(|_| random_tile(tile_kinds, rng)).collect()
}

/// Packs one lane's tiles away from its side's edge, returning the drops for the tiles that moved.
fn pack_lane(board: &mut Board, lane: &Lane) -> Vec<Drop> {
    let mut drops = Vec::new();
    let mut to = lane.cells.len();
    for from in (0..lane.cells.len()).rev() {
        let Some(tile) = board.tiles[tile_index(lane.cells[from], board.width)] else {
            continue;
        };
        to -= 1;
        board.tiles[tile_index(lane.cells[from], board.width)] = None;
        board.tiles[tile_index(lane.cells[to], board.width)] = Some(tile);
        if from != to {
            drops.push(Drop {
                from: lane.cells[from],
                to: lane.cells[to],
                tile,
                is_new: false,
            });
        }
    }
    drops
}

impl Settling {
    /// Packs each lane's tiles away from its side's edge and fills the gap from the edge: the lane's
    /// incoming tile goes deepest, and a fresh random tile queues behind each one that enters.
    /// Returns the drops.
    pub fn refill(&mut self, options: &Options, rng: &mut impl Rng) -> Vec<Drop> {
        let mut drops = Vec::new();
        for (lane_index, lane) in board_lanes(options).iter().enumerate() {
            drops.extend(pack_lane(&mut self.board, lane));
            let width = self.board.width;
            // Packing leaves the empty cells at the edge end of the lane.
            let gap = lane
                .cells
                .iter()
                .filter(|&&cell| self.board.tiles[tile_index(cell, width)].is_none())
                .count();
            for entered in 0..gap {
                let tile = self.incoming[lane_index];
                self.incoming[lane_index] = random_tile(options.tile_kinds, rng);
                let to = lane.cells[gap - 1 - entered];
                self.board.tiles[tile_index(to, width)] = Some(tile);
                drops.push(Drop {
                    from: lane_point(lane, -1 - entered as i32, options),
                    to,
                    tile,
                    is_new: true,
                });
            }
        }
        drops
    }
}
