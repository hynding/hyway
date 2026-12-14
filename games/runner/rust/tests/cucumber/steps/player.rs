use cucumber::then;

use crate::parsing::movement_name;
use crate::world::RunnerWorld;

#[then(expr = "the player should be {string}")]
fn player_should_be(world: &mut RunnerWorld, movement: String) {
    assert_eq!(movement_name(world.game().player.movement), movement);
}

#[then(expr = "the altitude should be {int}")]
fn altitude_should_be(world: &mut RunnerWorld, altitude: i32) {
    assert_eq!(world.game().player.altitude, altitude);
}
