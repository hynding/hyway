use cucumber::{then, when};
use hyway_core::data_structures::grids::{is_point_in_grid, open_path, GridPoint};

use crate::world::{parse_direction, CoreWorld};

fn point_text(point: GridPoint) -> String {
    format!("{},{}", point.x, point.y)
}

#[when(
    expr = "I follow the open path from {int},{int} {string} on a 4x4 grid with {string} closed"
)]
fn follow(world: &mut CoreWorld, x: i32, y: i32, direction: String, closed: String) {
    let is_open = |point| {
        is_point_in_grid(point, 4, 4) && !closed.split(' ').any(|text| text == point_text(point))
    };
    let path = open_path(GridPoint { x, y }, parse_direction(&direction), is_open);
    let texts: Vec<String> = path.into_iter().map(point_text).collect();
    world.text = texts.join(" ");
}

#[then(expr = "the open path should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
