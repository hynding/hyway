use cucumber::then;
use hyway_core::data_structures::grids::{is_point_in_grid, GridPoint};

use crate::world::CoreWorld;

#[then(expr = "the point {int},{int} in a {int}x{int} grid should be {word}")]
fn in_grid(_: &mut CoreWorld, x: i32, y: i32, w: i32, h: i32, expected: String) {
    assert_eq!(
        is_point_in_grid(GridPoint { x, y }, w, h),
        expected == "inside"
    );
}
