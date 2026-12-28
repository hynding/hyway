use cucumber::gherkin::Step;
use cucumber::{then, when};
use hyway_core::data_structures::grids::{
    equal_box_points, grid_points, has_equal_box, has_equal_box_swap, random_varied_grid,
    replaced_grid_items, ring_distance, swapped_grid_items, GridPoint, GridSize, VariedGridPlan,
};

use super::machine_learning::parsing::panic_message;
use super::open_path::{parse_points, points_text};
use crate::world::{join, CoreWorld, ScenarioRng};

/// Reads boxes written as "2 by 3, 1 by 4".
fn parse_boxes(text: &str) -> Vec<GridSize> {
    let parse = |side: &str| side.parse().expect("a side is a whole number");
    text.split(", ")
        .filter(|size| !size.is_empty())
        .map(|size| {
            let (width, height) = size.split_once(" by ").expect("a box is written w by h");
            GridSize {
                width: parse(width),
                height: parse(height),
            }
        })
        .collect()
}

fn table_rows(step: &Step) -> Vec<Vec<&str>> {
    let table = step.table.as_ref().expect("the step needs a table");
    table
        .rows
        .iter()
        .map(|row| row.iter().map(String::as_str).collect())
        .collect()
}

/// Writes rows as "a,b/c,d".
fn rows_text<T: std::fmt::Display>(rows: &[Vec<T>]) -> String {
    let lines: Vec<String> = rows.iter().map(join).collect();
    lines.join("/")
}

fn parse_rows(text: &str) -> Vec<Vec<usize>> {
    let parse = |kind: &str| kind.parse().expect("a kind is a whole number");
    text.split('/')
        .map(|row| row.split(',').map(parse).collect())
        .collect()
}

fn find_boxes(world: &mut CoreWorld, rows: &[Vec<&str>], boxes: &str) {
    let sizes = parse_boxes(boxes);
    world.text = points_text(&equal_box_points(rows, &sizes));
    world.boolean = has_equal_box(rows, &sizes);
}

#[then(expr = "the points of a {int} by {int} grid should be {string}")]
fn all_points(_: &mut CoreWorld, width: usize, height: usize, points: String) {
    assert_eq!(
        points_text(&grid_points(GridSize { width, height })),
        points
    );
}

#[when(expr = "I find the points in the equal boxes of {string} in the rows")]
fn find(world: &mut CoreWorld, boxes: String, step: &Step) {
    find_boxes(world, &table_rows(step), &boxes);
}

#[when(expr = "I find the points in the equal boxes of {string} in no rows")]
fn find_in_no_rows(world: &mut CoreWorld, boxes: String) {
    find_boxes(world, &[], &boxes);
}

#[then(expr = "the points in the boxes should be {string}")]
fn points_in_boxes(world: &mut CoreWorld, points: String) {
    assert_eq!(world.text, points);
}

#[when(expr = "I look for a swap that leaves an equal box of {string} in the rows")]
fn find_swap(world: &mut CoreWorld, boxes: String, step: &Step) {
    world.boolean = has_equal_box_swap(&table_rows(step), &parse_boxes(&boxes));
}

#[then(regex = r"^there should be such a (?:box|swap): (yes|no)$")]
fn has_box(world: &mut CoreWorld, answer: String) {
    assert_eq!(world.boolean, answer == "yes");
}

#[then(expr = "finding the equal boxes of {string} should fail with {string}")]
fn finding_fails(_: &mut CoreWorld, boxes: String, message: String) {
    let rows = [vec!["a"]];
    let actual = panic_message(|| equal_box_points(&rows, &parse_boxes(&boxes)));
    assert_eq!(actual, message);
}

#[when(regex = r"^I swap the grid items at (\d+,\d+) and (\d+,\d+) in the rows$")]
fn swap(world: &mut CoreWorld, first: String, second: String, step: &Step) {
    let points = parse_points(&format!("{first} {second}"));
    world.text = rows_text(&swapped_grid_items(&table_rows(step), points[0], points[1]));
}

#[when(expr = "I replace the grid items at {string} by {string} in the rows")]
fn replace(world: &mut CoreWorld, points: String, items: String, step: &Step) {
    let items: Vec<&str> = items.split(',').collect();
    let replaced = replaced_grid_items(&table_rows(step), &parse_points(&points), &items);
    world.text = rows_text(&replaced);
}

#[then(expr = "the rows should be")]
fn rows(world: &mut CoreWorld, step: &Step) {
    assert_eq!(world.text, rows_text(&table_rows(step)));
}

#[then(expr = "replacing {int} grid items by {int} should fail with {string}")]
fn replacing_fails(_: &mut CoreWorld, points: usize, items: usize, message: String) {
    let points = grid_points(GridSize {
        width: points,
        height: 1,
    });
    let rows = [vec!["a", "b"]];
    let actual = panic_message(|| replaced_grid_items(&rows, &points, &vec!["x"; items]));
    assert_eq!(actual, message);
}

#[then(expr = "the ring distance from {int},{int} to {string} should be {int}")]
fn distance(_: &mut CoreWorld, x: i32, y: i32, centers: String, expected: usize) {
    let actual = ring_distance(GridPoint { x, y }, &parse_points(&centers));
    assert_eq!(actual, expected);
}

#[then(expr = "the ring distance to no centers should fail with {string}")]
fn distance_fails(_: &mut CoreWorld, message: String) {
    let actual = panic_message(|| ring_distance(GridPoint { x: 0, y: 0 }, &[]));
    assert_eq!(actual, message);
}

#[when(regex = r#"^I make a random varied grid of (\d+ by \d+) with (\d+) kinds and no "(.*)"$"#)]
fn make(world: &mut CoreWorld, size: String, kinds: usize, boxes: String) {
    let plan = VariedGridPlan {
        size: parse_boxes(&size)[0],
        kinds,
        boxes: parse_boxes(&boxes),
    };
    world.text = rows_text(&random_varied_grid(&plan, &mut world.machine_learning.rng));
}

#[then(expr = "the grid should be {int} by {int} of numbers below {int}")]
fn grid(world: &mut CoreWorld, width: usize, height: usize, kinds: usize) {
    let rows = parse_rows(&world.text);
    assert_eq!(rows.len(), height);
    assert!(rows.iter().all(|row| row.len() == width));
    assert!(rows.iter().flatten().all(|&kind| kind < kinds));
}

#[then(expr = "no box of {string} should hold one number")]
fn is_varied(world: &mut CoreWorld, boxes: String) {
    assert!(!has_equal_box(
        &parse_rows(&world.text),
        &parse_boxes(&boxes)
    ));
}

#[then(expr = "a random varied grid of 1 kind and no {string} should fail with {string}")]
fn making_fails(_: &mut CoreWorld, boxes: String, message: String) {
    let plan = VariedGridPlan {
        size: GridSize {
            width: 2,
            height: 2,
        },
        kinds: 1,
        boxes: parse_boxes(&boxes),
    };
    let mut rng = ScenarioRng::Scripted {
        values: vec![0.0],
        next: 0,
    };
    let actual = panic_message(|| random_varied_grid(&plan, &mut rng));
    assert_eq!(actual, message);
}
