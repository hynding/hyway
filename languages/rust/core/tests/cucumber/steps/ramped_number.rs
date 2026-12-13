use cucumber::then;
use hyway_core::math::ramp::ramped_number;

use crate::world::CoreWorld;

#[then(expr = "ramping {int} to {int} by {int} over {int} steps should give {int}")]
fn ramped(_: &mut CoreWorld, start: i64, limit: i64, by: i64, count: i64, expected: i64) {
    assert_eq!(ramped_number(start, limit, by, count), expected);
}
