use cucumber::World;
use game_ice_slide::{Cell, Event, GameState, Options};

/// Scenario state for the Ice slide steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct IceSlideWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub earlier_board: Option<Vec<Vec<Cell>>>,
}
