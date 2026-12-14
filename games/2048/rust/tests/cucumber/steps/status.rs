use cucumber::{then, when};

use crate::parsing::status_name;
use crate::world::Game2048World;

#[when("I continue the game")]
fn continue_game(world: &mut Game2048World) {
    world.game_mut().continue_game();
}

#[then("no move should be possible")]
fn no_move_possible(world: &mut Game2048World) {
    assert!(!world.game().can_move());
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut Game2048World, status: String) {
    assert_eq!(status_name(world.game().status), status);
}
