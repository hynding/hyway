//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::too_many_arguments,
    clippy::fn_params_excessive_bools,
    reason = "wasm-bindgen exports take flat values, not an options struct"
)]

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{DeathReason, Direction, GameState, Options, Status};

fn parse_direction(name: &str) -> Option<Direction> {
    match name {
        "up" => Some(Direction::Up),
        "down" => Some(Direction::Down),
        "left" => Some(Direction::Left),
        "right" => Some(Direction::Right),
        _ => None,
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

    #[must_use]
    pub fn width(&self) -> i32 {
        self.options.width
    }

    #[must_use]
    pub fn height(&self) -> i32 {
        self.options.height
    }

    /// Flat `[x, y, ...]`, head first.
    #[must_use]
    pub fn snake(&self) -> Vec<i32> {
        self.state.snake.iter().flat_map(|p| [p.x, p.y]).collect()
    }

    /// `[x, y]`, or empty when there is no food (board full).
    #[must_use]
    pub fn food(&self) -> Vec<i32> {
        self.state.food.map_or_else(Vec::new, |p| vec![p.x, p.y])
    }

    /// `"up"`, `"down"`, `"left"` or `"right"`: the direction of the last step.
    #[must_use]
    pub fn direction(&self) -> String {
        match self.state.direction {
            Direction::Up => "up",
            Direction::Down => "down",
            Direction::Left => "left",
            Direction::Right => "right",
        }
        .to_string()
    }

    #[must_use]
    pub fn score(&self) -> u32 {
        self.state.score
    }

    /// `"ready"`, `"playing"`, `"paused"`, `"won"` or `"lost"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Ready => "ready",
            Status::Playing => "playing",
            Status::Paused => "paused",
            Status::Won => "won",
            Status::Lost => "lost",
        }
        .to_string()
    }

    /// `"wall"`, `"self"` or empty when still alive.
    #[must_use]
    pub fn death_reason(&self) -> String {
        match self.state.death_reason {
            Some(DeathReason::Wall) => "wall",
            Some(DeathReason::SelfCollision) => "self",
            None => "",
        }
        .to_string()
    }

    #[must_use]
    pub fn interval_ms(&self) -> u32 {
        self.state.tick_interval_ms()
    }

    /// Queues a turn; returns false if it was ignored (reversal, repeat, full buffer, bad name).
    pub fn set_direction(&mut self, direction: &str) -> bool {
        parse_direction(direction).is_some_and(|d| self.state.set_direction(d))
    }

    pub fn toggle_pause(&mut self) {
        self.state.toggle_pause();
    }

    pub fn tick(&mut self) {
        self.state.tick(&mut self.rng);
    }

    pub fn restart(&mut self) {
        let (state, _) = GameState::new(self.options, &mut self.rng);
        self.state = state;
    }
}
