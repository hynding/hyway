//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use wasm_bindgen::prelude::*;

use crate::{DeathReason, Direction, GameState, Options, SeededRng, Status};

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
    pub fn new(seed: u32, width: i32, height: i32, wrap: bool) -> Game {
        let options = Options { width, height, wrap, ..Options::default() };
        let mut rng = SeededRng::new(seed as u64);
        let (state, _) = GameState::new(&mut rng, options);
        Game { state, rng, options }
    }

    pub fn width(&self) -> i32 {
        self.options.width
    }

    pub fn height(&self) -> i32 {
        self.options.height
    }

    /// Flat `[x, y, ...]`, head first.
    pub fn snake(&self) -> Vec<i32> {
        self.state.snake.iter().flat_map(|p| [p.x, p.y]).collect()
    }

    /// `[x, y]`, or empty when there is no food (board full).
    pub fn food(&self) -> Vec<i32> {
        self.state.food.map(|p| vec![p.x, p.y]).unwrap_or_default()
    }

    /// `"up"`, `"down"`, `"left"` or `"right"`: the direction of the last step.
    pub fn direction(&self) -> String {
        match self.state.direction {
            Direction::Up => "up",
            Direction::Down => "down",
            Direction::Left => "left",
            Direction::Right => "right",
        }
        .to_string()
    }

    pub fn score(&self) -> u32 {
        self.state.score
    }

    /// `"ready"`, `"playing"`, `"paused"`, `"won"` or `"lost"`.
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
    pub fn death_reason(&self) -> String {
        match self.state.death_reason {
            Some(DeathReason::Wall) => "wall",
            Some(DeathReason::SelfCollision) => "self",
            None => "",
        }
        .to_string()
    }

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
        let (state, _) = GameState::new(&mut self.rng, self.options);
        self.state = state;
    }
}
