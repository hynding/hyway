//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::too_many_arguments,
    clippy::fn_params_excessive_bools,
    reason = "wasm-bindgen exports take flat values, not an options struct"
)]

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, Options, Point, Status};

fn flat_usize(each: usize) -> f64 {
    f64::from(u32::try_from(each).expect("the number fits in a u32"))
}

fn parse_direction(name: &str) -> Option<Direction> {
    match name {
        "up" => Some(Direction::Up),
        "down" => Some(Direction::Down),
        "left" => Some(Direction::Left),
        "right" => Some(Direction::Right),
        _ => None,
    }
}

fn push_grid_point(flat: &mut Vec<f64>, each: Point) {
    flat.push(f64::from(each.x));
    flat.push(f64::from(each.y));
}

fn direction_place(each: Direction) -> f64 {
    match each {
        Direction::Up => 0.0,
        Direction::Down => 1.0,
        Direction::Left => 2.0,
        Direction::Right => 3.0,
    }
}

fn status_place(each: Status) -> f64 {
    match each {
        Status::Ready => 0.0,
        Status::Playing => 1.0,
        Status::Paused => 2.0,
        Status::Won => 3.0,
        Status::Lost => 4.0,
    }
}

#[wasm_bindgen(js_name = SnakeGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = SnakeGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, width: i32, height: i32, wrap: bool) -> Game {
        let options = Options {
            width,
            height,
            wrap,
            ..Options::default()
        };
        let mut rng = SeededRng::new(u64::from(seed));
        let (state, _) = GameState::new(options, &mut rng);
        Game {
            state,
            rng,
            options,
        }
    }

    /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
    /// among its words, and what may be nothing after a 1 or as a 0. In order:
    /// `width`, `height`, `snake`, `food`, `direction`, `score`, `status`, `interval ms`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(f64::from(self.options.width));
        flat.push(f64::from(self.options.height));
        flat.push(flat_usize(self.state.snake.len()));
        for each in &self.state.snake {
            push_grid_point(flat, *each);
        }
        if let Some(each) = self.state.food {
            flat.push(1.0);
            push_grid_point(flat, each);
        } else {
            flat.push(0.0);
        }
        flat.push(direction_place(self.state.direction));
        flat.push(f64::from(self.state.score));
        flat.push(status_place(self.state.status));
        flat.push(f64::from(self.state.tick_interval_ms()));
        numbers
    }

    /// Queue a direction change. Reversals and repeats (relative to the last
    /// queued direction) are ignored. Input while "ready" also starts the game.
    pub fn set_direction(&mut self, turn: &str) -> bool {
        parse_direction(turn).is_some_and(|read| self.state.set_direction(read))
    }

    pub fn toggle_pause(&mut self) {
        self.state.toggle_pause();
    }

    /// Advances the game one step. Does nothing unless the status is "playing".
    pub fn tick(&mut self) {
        self.state.tick(&mut self.rng);
    }

    pub fn restart(&mut self) {
        let (state, _) = GameState::new(self.options, &mut self.rng);
        self.state = state;
    }
}
