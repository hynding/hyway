use cucumber::World;
use game_queue_sort::{Event, GameState, Options, Pour};

/// Scenario state for the queue sort steps: the game under test and what the last step returned.
#[derive(Debug, Default, World)]
pub struct QueueSortWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub compared_states: Vec<GameState>,
    pub solution: Option<Vec<Pour>>,
}

impl QueueSortWorld {
    pub fn game(&self) -> &GameState {
        self.state
            .as_ref()
            .expect("no game: add a step that sets the queues or starts a game")
    }

    pub fn game_mut(&mut self) -> &mut GameState {
        self.state
            .as_mut()
            .expect("no game: add a step that sets the queues or starts a game")
    }

    pub fn solution(&self) -> &[Pour] {
        self.solution
            .as_deref()
            .expect("no solution: add a step that asks for one")
    }
}
