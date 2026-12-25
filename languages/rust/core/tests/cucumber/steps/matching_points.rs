use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::data_structures::grids::matching_points;

use super::open_path::points_text;
use crate::world::CoreWorld;

#[when(expr = "I find the points of {string} in the rows")]
fn find(world: &mut CoreWorld, item: String, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let rows: Vec<Vec<&str>> = table
        .rows
        .iter()
        .map(|row| row.iter().map(String::as_str).collect())
        .collect();
    world.text = points_text(&matching_points(&rows, |other| other == item));
}

#[then(expr = "the matching points should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
