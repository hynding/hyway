use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::data_structures::grids::{grid_item, GridPoint};

use crate::world::CoreWorld;

#[when(expr = "I get the grid item at {int},{int} in the rows")]
fn get(world: &mut CoreWorld, x: i32, y: i32, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let rows: Vec<Vec<&str>> = table
        .rows
        .iter()
        .map(|row| row.iter().map(String::as_str).collect())
        .collect();
    world.text = grid_item(&rows, GridPoint { x, y }).to_string();
}

#[then(expr = "the grid item should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
