use cucumber::World;
use game_snake::{Event, GameState, Options};

/// Scenario state for the snake steps: the game under test and the last tick's events.
#[derive(Debug, Default, World)]
pub struct SnakeWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
}

impl SnakeWorld {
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
