//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, GridPoint, Options, Status, Tile};

fn flat_usize(each: usize) -> f64 {
    f64::from(u32::try_from(each).expect("the number fits in a u32"))
}

/// How many items there are, then each.
fn push_each<T: Copy>(flat: &mut Vec<f64>, items: &[T], push: fn(&mut Vec<f64>, T)) {
    flat.push(flat_usize(items.len()));
    for each in items {
        push(flat, *each);
    }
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

fn push_grid_point(flat: &mut Vec<f64>, each: GridPoint) {
    flat.push(f64::from(each.x));
    flat.push(f64::from(each.y));
}

fn push_tile(flat: &mut Vec<f64>, each: Tile) {
    flat.push(flat_usize(each.id));
    flat.push(flat_usize(each.value));
    push_grid_point(flat, each.at);
}

fn status_place(each: Status) -> f64 {
    match each {
        Status::Playing => 0.0,
        Status::Won => 1.0,
        Status::Lost => 2.0,
    }
}

#[wasm_bindgen(js_name = Game2048)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = Game2048)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> Game {
        let options = Options::default();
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
    /// `width`, `height`, `tiles`, `score`, `best`, `status`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(self.options.size));
        flat.push(flat_usize(self.options.size));
        push_each(flat, &self.state.tiles, push_tile);
        flat.push(flat_usize(self.state.score));
        flat.push(flat_usize(self.state.best));
        flat.push(status_place(self.state.status));
        numbers
    }

    /// A whole turn. Changes nothing when the slide changes nothing, and once the game is won or lost.
    pub fn apply_move(&mut self, direction: &str) {
        if let Some(read) = parse_direction(direction) {
            self.state.apply_move(read, &mut self.rng);
        }
    }

    /// Starts over with the same options; the best score and the ids already given are kept.
    pub fn restart(&mut self) {
        self.state.play_again(&mut self.rng);
    }

    /// The player goes on after reaching the target.
    pub fn continue_game(&mut self) {
        self.state.continue_game();
    }
}
