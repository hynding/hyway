//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::cast_possible_truncation,
    reason = "the par is at most a few hundred slides, far below u32::MAX"
)]

use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, GridPoint, Options, SeededRng, Status};

fn parse_direction(name: &str) -> Option<Direction> {
    match name {
        "up" => Some(Direction::Up),
        "down" => Some(Direction::Down),
        "left" => Some(Direction::Left),
        "right" => Some(Direction::Right),
        _ => None,
    }
}

fn direction_name(direction: Direction) -> &'static str {
    match direction {
        Direction::Up => "up",
        Direction::Down => "down",
        Direction::Left => "left",
        Direction::Right => "right",
    }
}

/// Flat `[x, y, x, y, ...]`.
fn flat_points(points: &[GridPoint]) -> Vec<i32> {
    points.iter().flat_map(|point| [point.x, point.y]).collect()
}

#[wasm_bindgen(js_name = IceSlide)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
}

#[wasm_bindgen(js_class = IceSlide)]
impl Game {
    /// A game with the default options, its levels drawn from `seed`.
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32) -> Game {
        let mut rng = SeededRng::new(u64::from(seed));
        let state = GameState::new(Options::default(), &mut rng);
        Game { state, rng }
    }

    #[must_use]
    pub fn width(&self) -> usize {
        self.state.level.width
    }

    #[must_use]
    pub fn height(&self) -> usize {
        self.state.level.height
    }

    /// Flat `[x, y, ...]`, two numbers per rock.
    #[must_use]
    pub fn rocks(&self) -> Vec<i32> {
        flat_points(&self.state.level.rocks)
    }

    /// Flat `[x, y, ...]`, two numbers per gem not collected yet.
    #[must_use]
    pub fn gems(&self) -> Vec<i32> {
        flat_points(&self.state.gems)
    }

    /// `[x, y]`.
    #[must_use]
    pub fn piece(&self) -> Vec<i32> {
        flat_points(&[self.state.piece])
    }

    #[must_use]
    pub fn moves(&self) -> u32 {
        self.state.moves
    }

    /// `undefined` when the level has no solution.
    #[must_use]
    pub fn par(&self) -> Option<u32> {
        self.state.par.map(|par| par as u32)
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

    /// `direction` is `"up"`, `"down"`, `"left"` or `"right"`. Returns true if the piece moved.
    pub fn slide(&mut self, direction: &str) -> bool {
        parse_direction(direction).is_some_and(|d| !self.state.slide(d).is_empty())
    }

    /// The first slide of a shortest solution from here; `undefined` when there is none.
    #[must_use]
    pub fn hint(&self) -> Option<String> {
        let solution = self.state.solve()?;
        solution
            .first()
            .map(|&direction| direction_name(direction).to_string())
    }

    pub fn restart(&mut self) {
        self.state.restart();
    }

    pub fn new_level(&mut self) {
        self.state = GameState::new(Options::default(), &mut self.rng);
    }
}
