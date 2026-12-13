use cucumber::then;

use crate::world::{direction_name, parse_direction, CoreWorld};

#[then(expr = "the opposite of {string} should be {string}")]
fn opposite(_: &mut CoreWorld, name: String, expected: String) {
    assert_eq!(direction_name(parse_direction(&name).opposite()), expected);
}

#[then(expr = "the delta of {string} should be {int},{int}")]
fn delta(_: &mut CoreWorld, name: String, dx: i32, dy: i32) {
    assert_eq!(parse_direction(&name).delta(), (dx, dy));
}
