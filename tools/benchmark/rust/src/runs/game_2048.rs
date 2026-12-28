use std::hint::black_box;

use game_2048::{Direction, GameState, Options};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
const DIRECTIONS: [Direction; 4] = [
    Direction::Up,
    Direction::Right,
    Direction::Down,
    Direction::Left,
];
/// A board halfway through a game, on which every direction moves something.
const BOARD: [[usize; 4]; 4] = [[2, 64, 4, 4], [4, 2, 32, 2], [0, 4, 4, 8], [0, 0, 8, 4]];

/// One turn each way, every time on a copy of the same board.
pub fn runs() -> Vec<Run> {
    let mut random = SeededRng::new(SEED);
    let board = BOARD.map(Vec::from);
    let game = GameState::from_board(&board, Options::default());
    vec![Run::new("2048: move", move || {
        for direction in DIRECTIONS {
            let mut game = game.clone();
            black_box(game.apply_move(direction, &mut random));
        }
        4
    })]
}
