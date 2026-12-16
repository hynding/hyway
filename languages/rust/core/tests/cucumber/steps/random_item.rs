use cucumber::{then, when};
use hyway_core::data_structures::arrays::random_item;

use crate::steps::random_boolean::Fixed;
use crate::world::CoreWorld;

#[when(expr = "I pick a random item from {string} with a fixed random of {float}")]
fn pick(world: &mut CoreWorld, items: String, fixed: f64) {
    let items: Vec<&str> = items.split(',').filter(|s| !s.is_empty()).collect();
    world.text = random_item(&items, &mut Fixed(fixed))
        .map_or("none".into(), ToString::to_string);
}

#[then(expr = "the random item should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
