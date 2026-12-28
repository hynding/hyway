use std::hint::black_box;

use game_match_tile_group::{GameState, GridPoint, Options, TilePair};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
const SIZE: usize = 8;
/// One board of the default size for both languages.
const ROWS: [[usize; SIZE]; SIZE] = [
    [3, 0, 3, 5, 5, 1, 3, 4],
    [2, 5, 2, 2, 0, 2, 1, 0],
    [2, 0, 2, 4, 1, 1, 0, 2],
    [3, 4, 1, 1, 4, 3, 4, 1],
    [4, 2, 4, 5, 1, 4, 0, 1],
    [2, 1, 0, 4, 3, 0, 1, 0],
    [3, 5, 1, 5, 4, 2, 1, 4],
    [5, 5, 3, 5, 5, 4, 0, 0],
];
/// A swap that lines up a match on `ROWS`.
const PAIR: TilePair = TilePair {
    one: GridPoint { x: 0, y: 1 },
    other: GridPoint { x: 1, y: 1 },
};

pub fn runs() -> Vec<Run> {
    vec![new_game_run(), swap_run(), can_swap_run()]
}

fn new_game_run() -> Run {
    let mut random = SeededRng::new(SEED);
    let options = Options::default();
    Run::new("match tile group: new game", move || {
        black_box(GameState::new(&options, &mut random));
        1
    })
}

/// The same swap each time, on a copy of the board, with whatever its refills line up.
fn swap_run() -> Run {
    let mut random = SeededRng::new(SEED);
    let game = GameState::from_rows(&ROWS.map(Vec::from), &Options::default(), &mut random);
    Run::new("match tile group: swap", move || {
        let mut game = game.clone();
        black_box(game.swap(PAIR, &mut random));
        1
    })
}

/// No two tiles of a kind are next to each other or one apart, so that no swap lines them up.
fn stuck_rows() -> Vec<Vec<usize>> {
    let kinds = Options::default().tile_kinds;
    (0..SIZE)
        .map(|y| (0..SIZE).map(|x| (x + 2 * y) % kinds).collect())
        .collect()
}

/// A board on which every swap has to be tried.
fn can_swap_run() -> Run {
    let mut random = SeededRng::new(SEED);
    let game = GameState::from_rows(&stuck_rows(), &Options::default(), &mut random);
    Run::new("match tile group: can swap, stuck", move || {
        black_box(game.can_swap());
        1
    })
}
