use std::hint::black_box;

use game_queue_sort::{Board, GameState, Options};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
/// The full queues of one deal of the default size for both languages.
const FULL_QUEUES: [[usize; 4]; 6] = [
    [3, 5, 5, 3],
    [2, 3, 6, 1],
    [5, 1, 2, 1],
    [4, 6, 4, 2],
    [4, 6, 2, 5],
    [6, 3, 1, 4],
];
const FIRST_EMPTY: usize = 6;

pub fn runs() -> Vec<Run> {
    vec![new_game_run(), pour_run(), solution_run()]
}

fn new_game_run() -> Run {
    let mut random = SeededRng::new(SEED);
    Run::new("queue sort: new game", move || {
        black_box(GameState::new(Options::default(), &mut random));
        1
    })
}

fn dealt_game() -> GameState {
    let mut queues: Vec<Vec<usize>> = FULL_QUEUES.map(Vec::from).into();
    queues.extend([Vec::new(), Vec::new()]);
    GameState::from_board(Board {
        queues,
        queue_size: 4,
    })
}

/// A pour into an empty queue, and the same one taken back.
fn pour_run() -> Run {
    let mut game = dealt_game();
    Run::new("queue sort: pour, undo", move || {
        black_box(game.pour(0, FIRST_EMPTY));
        black_box(game.undo());
        2
    })
}

fn solution_run() -> Run {
    let game = dealt_game();
    Run::new("queue sort: solution", move || {
        black_box(game.solution());
        1
    })
}
