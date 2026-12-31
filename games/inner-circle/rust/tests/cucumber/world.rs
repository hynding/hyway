use cucumber::World;
use game_inner_circle::{Event, GameState, Options};
use hyway_core::math::random::SeededRng;

/// Scenario state for the Inner circle steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct InnerCircleWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub random: Option<SeededRng>,
}
