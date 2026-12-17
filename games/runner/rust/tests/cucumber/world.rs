use cucumber::World;
use game_runner::{Event, GameState, Options};

/// Scenario state for the runner steps: the game under test and the events of the last step.
#[derive(Debug, Default, World)]
pub struct RunnerWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
}

impl RunnerWorld {
    pub fn game(&self) -> &GameState {
        self.state
            .as_ref()
            .expect("no game: add a step that creates a new game")
    }

    pub fn game_mut(&mut self) -> &mut GameState {
        self.state
            .as_mut()
            .expect("no game: add a step that creates a new game")
    }
}
