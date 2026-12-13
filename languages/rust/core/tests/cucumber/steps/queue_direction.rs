use cucumber::{given, then, when};
use hyway_core::math::geometry::queue_direction;

use crate::world::{direction_name, join, parse_direction, CoreWorld};

#[given(expr = "the current direction is {string}")]
fn current_direction(world: &mut CoreWorld, name: String) {
    world.direction = Some(parse_direction(&name));
}

#[when(expr = "I queue the directions {string} with a limit of {int}")]
fn queue_directions(world: &mut CoreWorld, names: String, limit: usize) {
    let current = world.direction.expect("current direction");
    world.queue.clear();
    for name in names.split(',') {
        queue_direction(&mut world.queue, current, parse_direction(name), limit);
    }
}

#[then(expr = "the direction queue should be {string}")]
fn direction_queue(world: &mut CoreWorld, expected: String) {
    assert_eq!(join(world.queue.iter().map(|d| direction_name(*d))), expected);
}
