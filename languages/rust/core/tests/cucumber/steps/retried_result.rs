use cucumber::{then, when};
use hyway_core::math::random::retried_result;

use crate::world::CoreWorld;

#[when(expr = "I retry at most {int} times an attempt that works on try {int}")]
fn retry(world: &mut CoreWorld, attempts: usize, working: usize) {
    let mut tried = 0;
    let result = retried_result(attempts, || {
        tried += 1;
        (tried == working).then_some(tried)
    });
    world.text = result.map_or("none".to_string(), |tried| tried.to_string());
}

#[then(expr = "the retried result should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
