use cucumber::{then, when};

use crate::parsing::{event_name, parse_direction, status_name};
use crate::world::IceSlideWorld;

#[when(expr = "I slide {string}")]
fn slide(world: &mut IceSlideWorld, direction: String) {
    world.events = world.game_mut().slide(parse_direction(&direction));
}

#[when("I restart the level")]
fn restart(world: &mut IceSlideWorld) {
    world.game_mut().restart();
}

#[then("nothing should have moved")]
fn nothing_moved(world: &mut IceSlideWorld) {
    assert!(world.events.is_empty(), "the slide moved the piece");
}

#[then(expr = "the moves should be {int}")]
fn moves_should_be(world: &mut IceSlideWorld, moves: u32) {
    assert_eq!(world.game().moves, moves);
}

#[then(expr = "the events should be {string}")]
fn events_should_be(world: &mut IceSlideWorld, names: String) {
    let actual: Vec<_> = world.events.iter().map(event_name).collect();
    assert_eq!(actual.join(","), names);
}

#[then(expr = "the status should be {string}")]
fn status_should_be(world: &mut IceSlideWorld, status: String) {
    assert_eq!(status_name(world.game().status), status);
}
