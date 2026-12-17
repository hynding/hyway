use cucumber::World;
use game_2048::{Event, GameState, MoveResult, Options};

/// Scenario state for the 2048 steps: the game under test and the last result.
#[derive(Debug, Default, World)]
pub struct Game2048World {
    pub options: Options,
    pub state: Option<GameState>,
    pub last_result: Option<MoveResult>,
    pub compared_states: Vec<GameState>,
}

impl Game2048World {
    pub fn game(&self) -> &GameState {
        self.state
            .as_ref()
            .expect("no game: add a step that creates the board or a new game")
    }

    pub fn game_mut(&mut self) -> &mut GameState {
        self.state
            .as_mut()
            .expect("no game: add a step that creates the board or a new game")
    }

    pub fn result(&self) -> &MoveResult {
        self.last_result
            .as_ref()
            .expect("no result: add a step that slides or moves")
    }

    pub fn events(&self) -> &[Event] {
        &self.result().events
    }
}
