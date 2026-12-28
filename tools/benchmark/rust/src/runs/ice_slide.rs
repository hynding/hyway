use std::hint::black_box;

use game_ice_slide::{Cell, Direction, GameState, Options};
use hyway_core::math::random::SeededRng;

use super::Run;

const SEED: u64 = 1;
const DIRECTIONS: [Direction; 4] = [
    Direction::Up,
    Direction::Right,
    Direction::Down,
    Direction::Left,
];
/// One level of the default size for both languages, whose seeds give different ones.
const LEVEL: [&str; 8] = [
    "...#.*.#", ".....*.*", "#...#.#.", "......#.", ".##....#", "*.....@.", ".#......", ".....*..",
];

pub fn runs() -> Vec<Run> {
    vec![new_game_run(), slide_run(), solution_run()]
}

fn new_game_run() -> Run {
    let mut random = SeededRng::new(SEED);
    Run::new("ice slide: new game", move || {
        black_box(GameState::new(Options::default(), &mut random));
        1
    })
}

fn level_game() -> GameState {
    let grid: Vec<Vec<Cell>> = LEVEL
        .iter()
        .map(|row| row.chars().map(cell).collect())
        .collect();
    GameState::from_grid(&grid)
}

fn cell(symbol: char) -> Cell {
    match symbol {
        '#' => Cell::Rock,
        '*' => Cell::Gem,
        '@' => Cell::Piece,
        _ => Cell::Ice,
    }
}

/// One slide each way, from the start again each time, so that the level is never won.
fn slide_run() -> Run {
    let mut game = level_game();
    Run::new("ice slide: slide", move || {
        game.restart();
        for direction in DIRECTIONS {
            black_box(game.slide(direction));
        }
        4
    })
}

fn solution_run() -> Run {
    let game = level_game();
    Run::new("ice slide: solution", move || {
        black_box(game.solution());
        1
    })
}
