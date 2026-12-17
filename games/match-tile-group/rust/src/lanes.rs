#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    reason = "board sides are at most MAX_BOARD_LENGTH"
)]

use hyway_core::data_structures::grids::GridPoint;

use crate::constants::SIDES;
use crate::{Lane, Options, Side};

fn distance_to_side(point: GridPoint, side: Side, options: &Options) -> i32 {
    match side {
        Side::Top => point.y,
        Side::Bottom => options.height as i32 - 1 - point.y,
        Side::Left => point.x,
        Side::Right => options.width as i32 - 1 - point.x,
    }
}

/// The configured side nearest to a cell; ties go to the first in `SIDES` order.
pub fn cell_side(point: GridPoint, options: &Options) -> Side {
    SIDES
        .iter()
        .copied()
        .filter(|side| options.sides.contains(side))
        .min_by_key(|&side| distance_to_side(point, side, options))
        .expect("sides must name at least one side")
}

/// The cell `index` steps in from a lane's edge; negative indices are outside the board.
#[must_use]
pub fn lane_point(lane: &Lane, index: i32, options: &Options) -> GridPoint {
    let line_position = lane.line as i32;
    match lane.side {
        Side::Top => GridPoint {
            x: line_position,
            y: index,
        },
        Side::Bottom => GridPoint {
            x: line_position,
            y: options.height as i32 - 1 - index,
        },
        Side::Left => GridPoint {
            x: index,
            y: line_position,
        },
        Side::Right => GridPoint {
            x: options.width as i32 - 1 - index,
            y: line_position,
        },
    }
}

fn is_vertical(side: Side) -> bool {
    matches!(side, Side::Top | Side::Bottom)
}

/// Every non-empty lane, by side in `SIDES` order, then by line.
pub fn board_lanes(options: &Options) -> Vec<Lane> {
    let mut lanes = Vec::new();
    for side in SIDES
        .iter()
        .copied()
        .filter(|side| options.sides.contains(side))
    {
        let (line_count, depth) = if is_vertical(side) {
            (options.width, options.height)
        } else {
            (options.height, options.width)
        };
        for line in 0..line_count {
            let mut lane = Lane {
                side,
                line,
                cells: Vec::new(),
            };
            lane.cells = (0..depth as i32)
                .map(|index| lane_point(&lane, index, options))
                .filter(|&point| cell_side(point, options) == side)
                .collect();
            if !lane.cells.is_empty() {
                lanes.push(lane);
            }
        }
    }
    lanes
}
