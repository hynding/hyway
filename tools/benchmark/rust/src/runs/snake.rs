use std::hint::black_box;

use game_snake::{GameState, Options, Point, Status};
use hyway_core::math::random::SeededRng;

use super::Run;

/// Calls made between two looks at the clock.
const BATCH: u32 = 100;
const SEED: u64 = 1;
/// As many cells as snake's own board, in one row that wraps, so a snake can go on for ever.
const RING_LENGTH: i32 = 400;
const LENGTHS: [i32; 3] = [3, 40, 200];

pub fn runs() -> Vec<Run> {
    let mut runs: Vec<Run> = LENGTHS.into_iter().map(tick_run).collect();
    runs.push(Run::new("snake: tick that eats", eat));
    runs
}

fn ring_game(initial_length: i32) -> GameState {
    let options = Options {
        width: RING_LENGTH,
        height: 1,
        wrap: true,
        initial_length,
        ..Options::default()
    };
    let (mut game, _) = GameState::new(options, &mut SeededRng::new(SEED));
    game.start();
    game.food = None;
    game
}

fn tick_run(length: i32) -> Run {
    let mut random = SeededRng::new(SEED);
    let mut game = ring_game(length);
    Run::new(format!("snake: tick, length {length}"), move || {
        for _ in 0..BATCH {
            black_box(game.tick(&mut random));
        }
        BATCH
    })
}

/// Every tick eats, from a snake of 3 until the board is full.
fn eat() -> u32 {
    let mut random = SeededRng::new(SEED);
    let mut game = ring_game(LENGTHS[0]);
    let mut meals = 0;
    while game.status == Status::Playing {
        game.food = Some(Point {
            x: (game.snake[0].x + 1) % RING_LENGTH,
            y: 0,
        });
        black_box(game.tick(&mut random));
        meals += 1;
    }
    meals
}
