//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, GridPoint, Options, Status};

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

fn status_place(each: Status) -> f64 {
    match each {
        Status::Playing => 0.0,
        Status::Won => 1.0,
    }
}

#[wasm_bindgen(js_name = IceSlideGame)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
    options: Options,
}

#[wasm_bindgen(js_class = IceSlideGame)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> Game {
        let options = Options::default();
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(options, &mut rng);
        Game {
            state,
            rng,
            options,
        }
    }

    /// All that a renderer reads, as one flat array: a list after its length, a choice as its place
    /// among its words, and what may be nothing after a 1 or as a 0. In order:
    /// `width`, `height`, `rocks`, `gems`, `piece`, `moves`, `par`, `status`.
    #[must_use]
    pub fn snapshot(&self) -> Vec<f64> {
        let mut numbers = Vec::new();
        let flat = &mut numbers;
        flat.push(flat_usize(self.state.level.width));
        flat.push(flat_usize(self.state.level.height));
        push_each(flat, &self.state.level.rocks, push_grid_point);
        push_each(flat, &self.state.gems, push_grid_point);
        push_grid_point(flat, self.state.piece);
        flat.push(f64::from(self.state.moves));
        if let Some(each) = self.state.par {
            flat.push(1.0);
            flat.push(flat_usize(each));
        } else {
            flat.push(0.0);
        }
        flat.push(status_place(self.state.status));
        numbers
    }

    /// Slides the piece until a rock or the edge stops it, collecting every gem on the way.
    /// A blocked slide, or one after the level is won, changes nothing and costs no move.
    pub fn slide(&mut self, direction: &str) {
        if let Some(read) = parse_direction(direction) {
            self.state.slide(read);
        }
    }

    /// The same level from its start: the piece back where it began and every gem back in place.
    pub fn restart(&mut self) {
        self.state.restart();
    }

    pub fn new_level(&mut self) {
        self.state = GameState::new(self.options, &mut self.rng);
    }

    /// `"up"`, `"down"`, `"left"` or `"right"`, or `undefined` when there is none. The first slide of the solution from here, if there is one.
    #[must_use]
    pub fn hint(&self) -> Option<String> {
        self.state.hint().map(|each| {
            match each {
                Direction::Up => "up",
                Direction::Down => "down",
                Direction::Left => "left",
                Direction::Right => "right",
            }
            .to_string()
        })
    }
}
