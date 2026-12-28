use cucumber::World;
use game_match_tile_group::{Event, GameState, Options};
use hyway_core::math::random::ScriptedRng;

/// Scenario state for the Match tile group steps: what one step leaves for the next.
#[derive(Debug, Default, World)]
pub struct MatchTileGroupWorld {
    pub options: Options,
    pub state: Option<GameState>,
    pub events: Vec<Event>,
    pub random: Option<ScriptedRng>,
}
