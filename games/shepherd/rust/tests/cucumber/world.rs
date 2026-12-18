use cucumber::World;
use game_shepherd::{Critter, Event, GameState, Options, SeededRng};

/// Scenario state for the shepherd steps: the game under test and the events of the last sort.
#[derive(Debug, World)]
pub struct ShepherdWorld {
    pub options: Options,
    pub rng: SeededRng,
    pub pens: Vec<Critter>,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
}

impl Default for ShepherdWorld {
    fn default() -> Self {
        Self {
            options: Options::default(),
            rng: SeededRng::new(0),
            pens: Vec::new(),
            state: None,
            events: Vec::new(),
        }
    }
}

impl ShepherdWorld {
    pub fn game(&self) -> &GameState {
        self.state
            .as_ref()
            .expect("no game: add a step that starts a game or sets the critter")
    }
}
