use hyway_core::data_structures::graphs::{shortest_steps, StepGraph};
use hyway_core::data_structures::grids::GridPoint;
use hyway_core::math::geometry::Direction;

use crate::board::{cell_at, cell_index, slide_path};
use crate::constants::DIRECTIONS;
use crate::Level;

/// Where a slide from one cell ends and the gems it passes, as bits. A blocked slide ends where it
/// began.
struct Stop {
    cell: usize,
    gems: usize,
}

fn gem_bits(gems: &[GridPoint], path: &[GridPoint]) -> usize {
    gems.iter()
        .enumerate()
        .filter(|(_, gem)| path.contains(gem))
        .fold(0, |bits, (bit, _)| bits | (1 << bit))
}

/// The stops of the slides from one cell, in the order of `DIRECTIONS`.
fn cell_stops(level: &Level, gems: &[GridPoint], cell: usize) -> [Stop; DIRECTIONS.len()] {
    let from = cell_at(cell, level.width);
    DIRECTIONS.map(|direction| {
        let path = slide_path(level, from, direction);
        let last = path.last().copied().unwrap_or(from);
        Stop {
            cell: cell_index(last, level.width),
            gems: gem_bits(gems, &path),
        }
    })
}

/// The fewest slides that collect every gem in `gems`, starting with the piece at `piece`; empty
/// when there are none and `None` when they can't all be collected. Ties go to the direction first
/// in `DIRECTIONS`.
///
/// Searches over (cell, collected gems): a node is `cell << gem_count | collected`, and a step is a
/// place in `DIRECTIONS`.
pub fn solve(level: &Level, piece: GridPoint, gems: &[GridPoint]) -> Option<Vec<Direction>> {
    if gems.is_empty() {
        return Some(Vec::new());
    }
    let gem_count = gems.len();
    let cell_count = level.width * level.height;
    let every_gem = (1 << gem_count) - 1;
    let stops: Vec<_> = (0..cell_count)
        .map(|cell| cell_stops(level, gems, cell))
        .collect();
    let solution = shortest_steps(
        StepGraph {
            node_count: cell_count << gem_count,
            step_count: DIRECTIONS.len(),
            start: cell_index(piece, level.width) << gem_count,
        },
        |node, step| {
            let stop = &stops[node >> gem_count][step];
            (stop.cell << gem_count) | (node & every_gem) | stop.gems
        },
        |node| node & every_gem == every_gem,
    )?;
    Some(solution.into_iter().map(|step| DIRECTIONS[step]).collect())
}
