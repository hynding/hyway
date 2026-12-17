use cucumber::{given, then, when};
use hyway_core::math::geometry::is_direction_queueable;

use crate::world::{direction_name, join, parse_direction, CoreWorld};

#[given(expr = "the current direction is {string}")]
fn current_direction(world: &mut CoreWorld, name: String) {
    world.direction = Some(parse_direction(&name));
}

#[when(expr = "I queue the directions {string} with a limit of {int}")]
fn queue_directions(world: &mut CoreWorld, names: String, limit: usize) {
    let current = world.direction.expect("current direction");
    world.queue.clear();
    for next in names.split(',').map(parse_direction) {
        if is_direction_queueable(&world.queue, current, next, limit) {
            world.queue.push_back(next);
        }
    }
}

#[then(expr = "the direction queue should be {string}")]
fn direction_queue(world: &mut CoreWorld, expected: String) {
    assert_eq!(
        join(world.queue.iter().map(|d| direction_name(*d))),
        expected
    );
}
