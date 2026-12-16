//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:
//! typed arrays and strings instead of nested structs.
#![expect(
    clippy::cast_possible_truncation,
    reason = "rows and columns are below the board size, which is far below u32::MAX"
)]

use wasm_bindgen::prelude::*;

use crate::{Direction, GameState, Options, SeededRng, Status};

fn parse_direction(name: &str) -> Option<Direction> {
    match name {
        "up" => Some(Direction::Up),
        "down" => Some(Direction::Down),
        "left" => Some(Direction::Left),
        "right" => Some(Direction::Right),
        _ => None,
    }
}

#[wasm_bindgen(js_name = Game2048)]
pub struct Game {
    state: GameState,
    rng: SeededRng,
}

#[wasm_bindgen(js_class = Game2048)]
impl Game {
    #[wasm_bindgen(constructor)]
    #[must_use]
    pub fn new(seed: u32, best: u32) -> Game {
        let mut rng = SeededRng::new(u64::from(seed));
        let (state, _) = GameState::new(&mut rng, Options::default(), best);
        Game { state, rng }
    }

    #[must_use]
    pub fn size(&self) -> usize {
        self.state.size
    }

    /// Flat `[id, value, row, col, ...]`, four numbers per tile.
    #[must_use]
    pub fn tiles(&self) -> Vec<u32> {
        self.state
            .tiles
            .iter()
            .flat_map(|t| [t.id, t.value, t.pos.row as u32, t.pos.col as u32])
            .collect()
    }

    #[must_use]
    pub fn score(&self) -> u32 {
        self.state.score
    }

    #[must_use]
    pub fn best(&self) -> u32 {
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

    /// `direction` is `"up"`, `"down"`, `"left"` or `"right"`. Returns true if the board changed.
    #[wasm_bindgen(js_name = move)]
    pub fn do_move(&mut self, direction: &str) -> bool {
        match parse_direction(direction) {
            Some(d) => self.state.apply_move(d, &mut self.rng).moved,
            None => false,
        }
    }

    pub fn restart(&mut self) {
        let (state, _) = GameState::new(&mut self.rng, Options::default(), self.state.best);
        self.state = state;
    }

    pub fn keep_playing(&mut self) {
        self.state.continue_game();
    }
}
