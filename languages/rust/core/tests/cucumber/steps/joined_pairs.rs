use cucumber::{then, when};
use hyway_core::data_structures::arrays::joined_pairs;

use crate::world::CoreWorld;

#[when(expr = "I join equal neighbours of {string} into pairs")]
fn join_neighbours(world: &mut CoreWorld, text: String) {
    let items: Vec<&str> = text.split(',').filter(|item| !item.is_empty()).collect();
    let pairs = joined_pairs(&items, |first, second| first == second);
    let written: Vec<String> = pairs.iter().map(|pair| pair.join("+")).collect();
    world.text = written.join(",");
}

#[then(expr = "the joined pairs should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
