use cucumber::then;
use hyway_core::math::geometry::direction_degrees;

use crate::world::{direction_name, parse_direction, CoreWorld};

#[then(expr = "the opposite of {string} should be {string}")]
fn opposite(_: &mut CoreWorld, name: String, expected: String) {
    assert_eq!(direction_name(parse_direction(&name).opposite()), expected);
}

#[then(expr = "the delta of {string} should be {int},{int}")]
fn delta(_: &mut CoreWorld, name: String, dx: i32, dy: i32) {
    assert_eq!(parse_direction(&name).delta(), (dx, dy));
}

#[then(expr = "the direction {string} should be {int} degrees")]
fn degrees(_: &mut CoreWorld, name: String, expected: usize) {
    assert_eq!(direction_degrees(parse_direction(&name)), expected);
}
