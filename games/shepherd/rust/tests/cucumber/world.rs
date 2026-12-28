use cucumber::World;
use game_shepherd::{Critter, Event, GameState, Options};

/// Scenario state for the Shepherd steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct ShepherdWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub herd_critters: Option<Vec<Critter>>,
    pub newcomer: Option<Critter>,
}
