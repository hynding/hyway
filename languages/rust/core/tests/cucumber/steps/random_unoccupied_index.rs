use cucumber::{then, when};
use hyway_core::data_structures::arrays::random_unoccupied_index;

use crate::steps::random_boolean::Fixed;
use crate::world::CoreWorld;

#[when(
    expr = "I pick a random unoccupied index of {int} slots with {string} occupied and a fixed random of {float}"
)]
fn pick(world: &mut CoreWorld, count: usize, occupied: String, fixed: f64) {
    let occupied = occupied.split(',').filter_map(|v| v.parse::<usize>().ok());
    world.text = random_unoccupied_index(count, occupied, &mut Fixed(fixed))
        .map_or("none".into(), |index| index.to_string());
}

#[then(expr = "the random unoccupied index should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
