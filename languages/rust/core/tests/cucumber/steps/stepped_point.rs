use cucumber::{then, when};
use hyway_core::data_structures::grids::{stepped_point, GridPoint};

use crate::world::{parse_direction, CoreWorld};

#[when(expr = "I step the point {int},{int} {string}")]
fn step(world: &mut CoreWorld, x: i32, y: i32, name: String) {
    world.point = Some(stepped_point(GridPoint { x, y }, parse_direction(&name)));
}

#[then(expr = "the stepped point should be {int},{int}")]
fn result(world: &mut CoreWorld, x: i32, y: i32) {
    assert_eq!(world.point, Some(GridPoint { x, y }));
}
