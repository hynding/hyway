use cucumber::{then, when};
use hyway_core::math::random::random_integer;

use crate::steps::random_boolean::Fixed;
use crate::world::CoreWorld;

#[when(expr = "I draw a random integer between {int} and {int} with a fixed random of {float}")]
fn draw(world: &mut CoreWorld, a: i64, b: i64, fixed: f64) {
    world.integer = random_integer(a, b, &mut Fixed(fixed));
}

#[then(expr = "the random integer should be {int}")]
fn result(world: &mut CoreWorld, expected: i64) {
    assert_eq!(world.integer, expected);
}
