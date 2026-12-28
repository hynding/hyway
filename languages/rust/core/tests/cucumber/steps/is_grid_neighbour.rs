use cucumber::then;
use hyway_core::data_structures::grids::{is_grid_neighbour, GridPoint};

use crate::world::CoreWorld;

#[then(expr = "the points {int},{int} and {int},{int} should be neighbours: {word}")]
fn neighbours(_: &mut CoreWorld, x: i32, y: i32, other_x: i32, other_y: i32, expected: String) {
    let other = GridPoint {
        x: other_x,
        y: other_y,
    };
    assert_eq!(
        is_grid_neighbour(GridPoint { x, y }, other),
        expected == "yes"
    );
}
