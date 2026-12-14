use hyway_core::data_structures::arrays::equal_runs;
use hyway_core::data_structures::grids::GridPoint;

use crate::board::Board;
use crate::Tile;

fn mark_runs(line: &[Option<Tile>], match_size: usize, mut mark: impl FnMut(usize)) {
    for run in equal_runs(line, match_size) {
        if line[run.start].is_none() {
            continue;
        }
        (run.start..run.start + run.length).for_each(&mut mark);
    }
}

/// Every cell in a line of at least `match_size` tiles of one kind, row by row.
pub fn find_matched_cells(board: &Board, match_size: usize) -> Vec<GridPoint> {
    let (width, height) = (board.width, board.height);
    let mut matched = vec![false; board.tiles.len()];
    for y in 0..height {
        mark_runs(&board.tiles[y * width..(y + 1) * width], match_size, |x| matched[y * width + x] = true);
    }
    for x in 0..width {
        let column: Vec<Option<Tile>> = (0..height).map(|y| board.tiles[y * width + x]).collect();
        mark_runs(&column, match_size, |y| matched[y * width + x] = true);
    }
    matched
        .iter()
        .enumerate()
        .filter(|(_, &is_matched)| is_matched)
        .map(|(i, _)| GridPoint { x: (i % width) as i32, y: (i / width) as i32 })
        .collect()
}

pub fn is_swap_matching(board: &Board, a: GridPoint, b: GridPoint, match_size: usize) -> bool {
    let mut swapped = board.clone();
    swapped.swap(a, b);
    !find_matched_cells(&swapped, match_size).is_empty()
}

/// True when some swap of neighbouring tiles lines up a match.
pub fn has_matching_swap(board: &Board, match_size: usize) -> bool {
    for y in 0..board.height as i32 {
        for x in 0..board.width as i32 {
            let here = GridPoint { x, y };
            let right = GridPoint { x: x + 1, y };
            let below = GridPoint { x, y: y + 1 };
            if (x + 1) < board.width as i32 && is_swap_matching(board, here, right, match_size) {
                return true;
            }
            if (y + 1) < board.height as i32 && is_swap_matching(board, here, below, match_size) {
                return true;
            }
        }
    }
    false
}
