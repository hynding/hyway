use cucumber::World;
use game_ice_slide::{Event, GameState, Options};

/// Scenario state for the ice slide steps: the game under test and the events of the last slide.
#[derive(Debug, Default, World)]
pub struct IceSlideWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub compared_states: Vec<GameState>,
}

impl IceSlideWorld {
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
}
