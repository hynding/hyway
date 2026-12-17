use cucumber::then;
use hyway_core::data_structures::grids::{wrapped_point, GridPoint};

use crate::world::CoreWorld;

#[then(expr = "the point {int},{int} wrapped in a {int}x{int} grid should be {int},{int}")]
fn wrapped(_: &mut CoreWorld, x: i32, y: i32, w: i32, h: i32, ex: i32, ey: i32) {
    assert_eq!(
        wrapped_point(GridPoint { x, y }, w, h),
        GridPoint { x: ex, y: ey }
    );
}
