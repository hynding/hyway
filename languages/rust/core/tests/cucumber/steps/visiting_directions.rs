use cucumber::{then, when};
use hyway_core::data_structures::grids::{visiting_directions, GridPoint};

use super::machine_learning::parsing::panic_message;
use super::open_path::{parse_points, path_on};
use crate::world::{direction_name, join, CoreWorld};

#[when(
    expr = "I find the visiting directions from {int},{int} to {string} on a 4x4 grid with {string} closed"
)]
fn find(world: &mut CoreWorld, x: i32, y: i32, targets: String, closed: String) {
    let start = GridPoint { x, y };
    world.text = visiting_directions(start, &parse_points(&targets), path_on(&closed))
        .map_or("none".to_string(), |directions| {
            join(directions.into_iter().map(direction_name))
        });
}

#[then(expr = "the visiting directions should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}

#[then(expr = "finding the visiting directions to {int} targets should fail with {string}")]
fn find_fails(_world: &mut CoreWorld, count: usize, message: String) {
    let start = GridPoint { x: 0, y: 0 };
    let targets = vec![start; count];
    let actual = panic_message(|| visiting_directions(start, &targets, path_on("")));
    assert_eq!(actual, message);
}
