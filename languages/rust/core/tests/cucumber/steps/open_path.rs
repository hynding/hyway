use cucumber::{then, when};
use hyway_core::data_structures::grids::{is_point_in_grid, open_path, GridPoint};
use hyway_core::math::geometry::Direction;

use crate::world::{parse_direction, CoreWorld};

/// Reads points written as "x,y x,y".
pub fn parse_points(text: &str) -> Vec<GridPoint> {
    text.split_whitespace()
        .map(|point| {
            let (x, y) = point.split_once(',').expect("a point is written x,y");
            GridPoint {
                x: x.parse().expect("x is a whole number"),
                y: y.parse().expect("y is a whole number"),
            }
        })
        .collect()
}

pub fn points_text(points: &[GridPoint]) -> String {
    let texts: Vec<String> = points
        .iter()
        .map(|point| format!("{},{}", point.x, point.y))
        .collect();
    texts.join(" ")
}

/// The open paths on a 4x4 grid with the points in `closed` not open.
pub fn path_on(closed: &str) -> impl Fn(GridPoint, Direction) -> Vec<GridPoint> {
    let closed_points = parse_points(closed);
    move |from, direction| {
        open_path(from, direction, |point| {
            is_point_in_grid(point, 4, 4) && !closed_points.contains(&point)
        })
    }
}

#[when(
    expr = "I follow the open path from {int},{int} {string} on a 4x4 grid with {string} closed"
)]
fn follow(world: &mut CoreWorld, x: i32, y: i32, direction: String, closed: String) {
    let path = path_on(&closed)(GridPoint { x, y }, parse_direction(&direction));
    world.text = points_text(&path);
}

#[then(expr = "the open path should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
