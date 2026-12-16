#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "board sides are at most MAX_BOARD_LENGTH and on-board points are never negative"
)]

use hyway_core::data_structures::arrays::equal_runs;
use hyway_core::data_structures::grids::GridPoint;

use crate::board::Board;
use crate::{BoxSize, Explosion, Options, Tile};

/// What a settled board clears in one chain: every cleared cell (exploded ones too) and the explosions.
pub struct Clearing {
    pub cells: Vec<GridPoint>,
    pub exploded: Vec<Explosion>,
}

/// A box's width and height.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct BoxShape {
    pub width: usize,
    pub height: usize,
}

/// The box that matches for a match size: 2 by 2 for 3, 2 by 3 for 4, 3 by 3 for 5, 3 by 4 for 6.
#[must_use]
pub fn box_size(match_size: usize) -> BoxSize {
    BoxSize {
        short: match_size.div_ceil(2),
        long: match_size / 2 + 1,
    }
}

/// The box both ways round; once when it is square.
pub fn box_shapes(match_size: usize) -> Vec<BoxShape> {
    let BoxSize { short, long } = box_size(match_size);
    let mut shapes = vec![BoxShape {
        width: short,
        height: long,
    }];
    if long != short {
        shapes.push(BoxShape {
            width: long,
            height: short,
        });
    }
    shapes
}

/// The cells of a box with its top-left corner at `corner`.
pub fn box_cells(corner: GridPoint, shape: BoxShape) -> Vec<GridPoint> {
    (0..(shape.width * shape.height) as i32)
        .map(|i| GridPoint {
            x: corner.x + i % shape.width as i32,
            y: corner.y + i / shape.width as i32,
        })
        .collect()
}

fn mark_runs(line: &[Option<Tile>], match_size: usize, mut mark: impl FnMut(usize)) {
    for run in equal_runs(line, match_size) {
        if line[run.start].is_none() {
            continue;
        }
        (run.start..run.start + run.length).for_each(&mut mark);
    }
}

fn line_mask(board: &Board, match_size: usize) -> Vec<bool> {
    let (width, height) = (board.width, board.height);
    let mut matched = vec![false; board.tiles.len()];
    for y in 0..height {
        mark_runs(&board.tiles[y * width..(y + 1) * width], match_size, |x| {
            matched[y * width + x] = true;
        });
    }
    for x in 0..width {
        let column: Vec<Option<Tile>> = (0..height).map(|y| board.tiles[y * width + x]).collect();
        mark_runs(&column, match_size, |y| matched[y * width + x] = true);
    }
    matched
}

fn index(board: &Board, cell: GridPoint) -> usize {
    cell.y as usize * board.width + cell.x as usize
}

fn is_filled_box(board: &Board, cells: &[GridPoint]) -> bool {
    let first = board.tiles[index(board, cells[0])];
    first.is_some()
        && cells
            .iter()
            .all(|&cell| board.tiles[index(board, cell)] == first)
}

fn box_mask(board: &Board, match_size: usize) -> Vec<bool> {
    let mut matched = vec![false; board.tiles.len()];
    let fitting = box_shapes(match_size)
        .into_iter()
        .filter(|shape| shape.width <= board.width && shape.height <= board.height);
    let boxes = fitting
        .flat_map(|shape| box_corners(board, shape).map(move |corner| box_cells(corner, shape)));
    for cells in boxes.filter(|cells| is_filled_box(board, cells)) {
        for &cell in &cells {
            matched[index(board, cell)] = true;
        }
    }
    matched
}

/// Every top-left corner where a box of `shape` fits on the board, row by row.
fn box_corners(board: &Board, shape: BoxShape) -> impl Iterator<Item = GridPoint> {
    let last_x = (board.width - shape.width) as i32;
    let last_y = (board.height - shape.height) as i32;
    (0..=last_y).flat_map(move |y| (0..=last_x).map(move |x| GridPoint { x, y }))
}

fn cells_of(mask: &[bool], width: usize) -> Vec<GridPoint> {
    mask.iter()
        .enumerate()
        .filter(|(_, &is_set)| is_set)
        .map(|(i, _)| GridPoint {
            x: (i % width) as i32,
            y: (i / width) as i32,
        })
        .collect()
}

/// Line and box masks; the box mask is all false without box matches.
fn match_masks(board: &Board, rules: &Options) -> (Vec<bool>, Vec<bool>) {
    let lines = line_mask(board, rules.match_size);
    let boxes = if rules.box_matches {
        box_mask(board, rules.match_size)
    } else {
        vec![false; lines.len()]
    };
    (lines, boxes)
}

/// Every cell in a line of at least the match size, or in a matching box, row by row.
pub fn find_matched_cells(board: &Board, rules: &Options) -> Vec<GridPoint> {
    let (lines, boxes) = match_masks(board, rules);
    let matched: Vec<bool> = lines
        .iter()
        .zip(&boxes)
        .map(|(&line, &in_box)| line || in_box)
        .collect();
    cells_of(&matched, board.width)
}

/// Steps from a cell to the nearest box cell, diagonals counting as one.
fn ring_from(cell: GridPoint, box_cell_list: &[GridPoint]) -> usize {
    box_cell_list
        .iter()
        .map(|b| (b.x - cell.x).abs().max((b.y - cell.y).abs()) as usize)
        .min()
        .unwrap_or(usize::MAX)
}

/// Matched cells plus, with exploding boxes, every other tile within the blast radius of a box.
pub fn find_clearing(board: &Board, rules: &Options) -> Clearing {
    let (lines, boxes) = match_masks(board, rules);
    let mut cleared: Vec<bool> = lines
        .iter()
        .zip(&boxes)
        .map(|(&line, &in_box)| line || in_box)
        .collect();
    let box_cell_list = cells_of(&boxes, board.width);
    if !rules.exploding_boxes || box_cell_list.is_empty() {
        return Clearing {
            cells: cells_of(&cleared, board.width),
            exploded: Vec::new(),
        };
    }
    let untouched: Vec<bool> = cleared.iter().map(|&is_cleared| !is_cleared).collect();
    let mut exploded = Vec::new();
    for cell in cells_of(&untouched, board.width) {
        let ring = ring_from(cell, &box_cell_list);
        if ring > rules.blast_radius || board.tiles[index(board, cell)].is_none() {
            continue;
        }
        exploded.push(Explosion { cell, ring });
        cleared[index(board, cell)] = true;
    }
    Clearing {
        cells: cells_of(&cleared, board.width),
        exploded,
    }
}

/// True when swapping the two cells of `pair` lines up a match.
fn is_swap_matching(board: &Board, pair: (GridPoint, GridPoint), rules: &Options) -> bool {
    let mut swapped = board.clone();
    swapped.swap(pair.0, pair.1);
    !find_matched_cells(&swapped, rules).is_empty()
}

/// Each cell paired with its right and lower neighbour, where those are on the board.
fn neighbour_pairs(board: &Board) -> Vec<(GridPoint, GridPoint)> {
    let (width, height) = (board.width as i32, board.height as i32);
    let mut pairs = Vec::new();
    for y in 0..height {
        for x in 0..width {
            let here = GridPoint { x, y };
            if x + 1 < width {
                pairs.push((here, GridPoint { x: x + 1, y }));
            }
            if y + 1 < height {
                pairs.push((here, GridPoint { x, y: y + 1 }));
            }
        }
    }
    pairs
}

/// True when some swap of neighbouring tiles lines up a match.
pub fn has_matching_swap(board: &Board, rules: &Options) -> bool {
    neighbour_pairs(board)
        .into_iter()
        .any(|pair| is_swap_matching(board, pair, rules))
}
