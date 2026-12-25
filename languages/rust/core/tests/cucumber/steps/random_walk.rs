use cucumber::{then, when};
use hyway_core::data_structures::grids::{random_walk, GridPoint, WalkPlan};

use super::open_path::{path_on, points_text};
use crate::world::CoreWorld;

#[when(
    expr = "I take a random walk of {int} steps from {int},{int} on a 4x4 grid with {string} closed"
)]
fn walk(world: &mut CoreWorld, step_count: usize, x: i32, y: i32, closed: String) {
    let plan = WalkPlan {
        start: GridPoint { x, y },
        step_count,
    };
    let walked = random_walk(plan, path_on(&closed), &mut world.machine_learning.rng);
    world.text = points_text(&walked);
}

#[then(expr = "the walk should pass {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
