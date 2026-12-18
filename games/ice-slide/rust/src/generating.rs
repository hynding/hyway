#![expect(
    clippy::cast_possible_truncation,
    clippy::cast_possible_wrap,
    clippy::cast_sign_loss,
    reason = "indices are below the cell count, which is at most MAX_BOARD_LENGTH squared"
)]

use hyway_core::data_structures::arrays::random_item;
use hyway_core::math::random::{random_integer, Rng};

use crate::board::{cell_at, cell_index, slide_path};
use crate::constants::{DIRECTIONS, GENERATION_ATTEMPTS, SLIDES_PER_GEM};
use crate::{Level, Options};

/// Takes `count` different items from `candidates` at random, in the order they were taken.
fn pick_cells(candidates: &[usize], count: usize, rng: &mut impl Rng) -> Vec<usize> {
    let mut left = candidates.to_vec();
    (0..count)
        .map(|_| left.remove(random_integer(0, left.len() as i64 - 1, rng) as usize))
        .collect()
}

/// Slides the piece at random from the level's start and lists the cells it passed, each once and
/// without the start, in the order it first reached them. Stops early if the piece is boxed in.
fn walked_cells(level: &Level, slides: usize, rng: &mut impl Rng) -> Vec<usize> {
    let start = cell_index(level.start, level.width);
    let mut walked: Vec<usize> = Vec::new();
    let mut piece = level.start;
    for _ in 0..slides {
        let paths: Vec<_> = DIRECTIONS
            .iter()
            .map(|&direction| slide_path(level, piece, direction))
            .filter(|cells| !cells.is_empty())
            .collect();
        let Some(path) = random_item(&paths, rng) else {
            break;
        };
        for index in path.iter().map(|&point| cell_index(point, level.width)) {
            if index != start && !walked.contains(&index) {
                walked.push(index);
            }
        }
        piece = *path.last().expect("only paths with cells are picked");
    }
    walked
}

/// One try at a level; `None` when the random slides passed fewer cells than there are gems.
fn try_level(options: Options, rng: &mut impl Rng) -> Option<Level> {
    let Options { width, height, .. } = options;
    let all_cells: Vec<usize> = (0..width * height).collect();
    let placed = pick_cells(&all_cells, options.rocks + 1, rng);
    let to_point = |&index: &usize| cell_at(index, width);
    let mut level = Level {
        width,
        height,
        rocks: placed[..options.rocks].iter().map(to_point).collect(),
        gems: Vec::new(),
        start: to_point(&placed[options.rocks]),
    };
    let walked = walked_cells(&level, options.gems * SLIDES_PER_GEM, rng);
    if walked.len() < options.gems {
        return None;
    }
    level.gems = pick_cells(&walked, options.gems, rng)
        .iter()
        .map(to_point)
        .collect();
    Some(level)
}

/// A level that can always be solved: the gems lie where a run of random slides from the start
/// passed, so replaying those slides collects them all.
///
/// # Panics
/// With "could not generate a level with these options" if no try succeeds.
pub fn generate_level(options: Options, rng: &mut impl Rng) -> Level {
    (0..GENERATION_ATTEMPTS)
        .find_map(|_| try_level(options, rng))
        .expect("could not generate a level with these options")
}
