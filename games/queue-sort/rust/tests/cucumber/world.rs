use cucumber::World;
use game_queue_sort::{Board, Event, GameState, Options};

/// Scenario state for the Queue sort steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct QueueSortWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub earlier_board: Option<Board>,
}
