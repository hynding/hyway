use cucumber::{then, when};
use hyway_core::data_structures::arrays::shuffled_array;

use crate::steps::random_boolean::Fixed;
use crate::world::CoreWorld;

#[when(expr = "I shuffle {string} with a fixed random of {float}")]
fn shuffle(world: &mut CoreWorld, items: String, fixed: f64) {
    let items: Vec<&str> = items.split(',').collect();
    world.text = shuffled_array(&items, &mut Fixed(fixed)).join(",");
}

#[then(expr = "the shuffled array should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
