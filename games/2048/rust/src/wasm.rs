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

    /// Rows and columns.
    #[must_use]
    pub fn width(&self) -> usize {
        self.options.size
    }

    /// Rows and columns.
    #[must_use]
    pub fn height(&self) -> usize {
        self.options.size
    }

    /// As one flat array, each list after its length.
    #[must_use]
    pub fn tiles(&self) -> Vec<f64> {
        let shown = &self.state.tiles;
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        push_each(flat, shown, push_tile);
        numbers
    }

    #[must_use]
    pub fn score(&self) -> usize {
        self.state.score
    }

    /// The highest score of the games played in a row.
    #[must_use]
    pub fn best(&self) -> usize {
        self.state.best
    }

    /// `"playing"`, `"won"` or `"lost"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Playing => "playing",
            Status::Won => "won",
            Status::Lost => "lost",
        }
        .to_string()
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
