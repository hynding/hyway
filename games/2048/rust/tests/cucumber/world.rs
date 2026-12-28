use cucumber::World;
use game_2048::{Event, GameState, Options};

/// Scenario state for the 2048 steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct Game2048World {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub earlier_board: Option<Vec<Vec<usize>>>,
}
