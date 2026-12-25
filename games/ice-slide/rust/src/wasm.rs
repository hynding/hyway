//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.

use hyway_core::math::random::SeededRng;
use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, Options, Status};

fn parse_direction(name: &str) -> Option<Direction> {
    match name {
        "up" => Some(Direction::Up),
        "down" => Some(Direction::Down),
        "left" => Some(Direction::Left),
        "right" => Some(Direction::Right),
        _ => None,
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

    #[must_use]
    pub fn width(&self) -> usize {
        self.state.level.width
    }

    #[must_use]
    pub fn height(&self) -> usize {
        self.state.level.height
    }

    /// Flat `[x, y, ...]`.
    #[must_use]
    pub fn rocks(&self) -> Vec<i32> {
        self.state
            .level
            .rocks
            .iter()
            .flat_map(|each| [each.x, each.y])
            .collect()
    }

    /// Flat `[x, y, ...]`. The gems not collected yet, in the level's order.
    #[must_use]
    pub fn gems(&self) -> Vec<i32> {
        self.state
            .gems
            .iter()
            .flat_map(|each| [each.x, each.y])
            .collect()
    }

    /// `[x, y]`.
    #[must_use]
    pub fn piece(&self) -> Vec<i32> {
        vec![self.state.piece.x, self.state.piece.y]
    }

    #[must_use]
    pub fn moves(&self) -> u32 {
        self.state.moves
    }

    /// `undefined` when there is none. The fewest slides that solve the level from its start, if it can be solved.
    #[must_use]
    pub fn par(&self) -> Option<usize> {
        self.state.par
    }

    /// `"playing"` or `"won"`.
    #[must_use]
    pub fn status(&self) -> String {
        match self.state.status {
            Status::Playing => "playing",
            Status::Won => "won",
        }
        .to_string()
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
