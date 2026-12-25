//! Prints how long the Rust games take, in nanoseconds per call: the same calls as
//! `tools/benchmark/typescript` makes of the TypeScript ones.

mod nanoseconds;

use std::hint::black_box;

use game_ice_slide::{Cell, Direction, GameState as IceSlide, Options as IceSlideOptions};
use game_snake::{GameState as Snake, Options as SnakeOptions, Point, Status};
use hyway_core::math::random::SeededRng;

use nanoseconds::nanoseconds;

/// Calls made between two looks at the clock.
const BATCH: u32 = 100;
const SEED: u64 = 1;
/// As many cells as snake's own board, in one row that wraps, so a snake can go on for ever.
const RING_LENGTH: i32 = 400;
const SNAKE_LENGTHS: [i32; 3] = [3, 40, 200];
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

fn ring_game(initial_length: i32) -> Snake {
    let options = SnakeOptions {
        width: RING_LENGTH,
        height: 1,
        wrap: true,
        initial_length,
        ..SnakeOptions::default()
    };
    let (mut game, _) = Snake::new(options, &mut SeededRng::new(SEED));
    game.start();
    game.food = None;
    game
}

fn tick_nanoseconds(length: i32) -> f64 {
    let mut random = SeededRng::new(SEED);
    let mut game = ring_game(length);
    nanoseconds(|| {
        for _ in 0..BATCH {
            black_box(game.tick(&mut random));
        }
        BATCH
    })
}

/// Every tick eats, from a snake of 3 until the board is full.
fn meal_nanoseconds() -> f64 {
    nanoseconds(|| {
        let mut random = SeededRng::new(SEED);
        let mut game = ring_game(SNAKE_LENGTHS[0]);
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
    })
}

fn new_level_nanoseconds() -> f64 {
    let mut random = SeededRng::new(SEED);
    nanoseconds(|| {
        black_box(IceSlide::new(IceSlideOptions::default(), &mut random));
        1
    })
}

fn level_game() -> IceSlide {
    let grid: Vec<Vec<Cell>> = LEVEL
        .iter()
        .map(|row| row.chars().map(cell).collect())
        .collect();
    IceSlide::from_grid(&grid)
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
fn slide_nanoseconds() -> f64 {
    let mut game = level_game();
    nanoseconds(|| {
        game.restart();
        for direction in DIRECTIONS {
            black_box(game.slide(direction));
        }
        4
    })
}

fn solution_nanoseconds() -> f64 {
    let game = level_game();
    nanoseconds(|| {
        black_box(game.solution());
        1
    })
}

fn main() {
    for length in SNAKE_LENGTHS {
        println!(
            "snake: tick, length {length}: {:.0} ns",
            tick_nanoseconds(length)
        );
    }
    println!("snake: tick that eats: {:.0} ns", meal_nanoseconds());
    println!("ice slide: new game: {:.0} ns", new_level_nanoseconds());
    println!("ice slide: slide: {:.0} ns", slide_nanoseconds());
    println!("ice slide: solution: {:.0} ns", solution_nanoseconds());
}
