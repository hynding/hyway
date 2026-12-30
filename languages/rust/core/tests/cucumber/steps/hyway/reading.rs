use cucumber::given;

use super::parsing::file_text;
use crate::world::CoreWorld;

#[given(expr = "the hyway game {string} with its topic {string}")]
fn game_with_topic(world: &mut CoreWorld, game: String, topic: String) {
    world.hyway.game = file_text(&game);
    world.hyway.topic = file_text(&topic);
}
