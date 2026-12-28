use cucumber::{then, when};
use hyway_core::data_structures::arrays::sorted_items;

use crate::world::CoreWorld;

#[when(expr = "I sort {string} by length")]
fn sort(world: &mut CoreWorld, text: String) {
    let items: Vec<&str> = text.split(',').collect();
    let sorted = sorted_items(&items, |item| {
        i64::try_from(item.len()).expect("a short item")
    });
    world.text = sorted.join(",");
}

#[then(expr = "the sorted items should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
