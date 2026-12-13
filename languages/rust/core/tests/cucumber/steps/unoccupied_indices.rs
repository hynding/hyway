use cucumber::{then, when};
use hyway_core::data_structures::arrays::unoccupied_indices;

use crate::world::{join, CoreWorld};

#[when(expr = "I list the unoccupied indices of {int} slots with {string} occupied")]
fn list(world: &mut CoreWorld, count: usize, occupied: String) {
    let occupied = occupied.split(',').filter_map(|v| v.parse::<usize>().ok());
    world.text = join(unoccupied_indices(count, occupied));
}

#[then(expr = "the unoccupied indices should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
