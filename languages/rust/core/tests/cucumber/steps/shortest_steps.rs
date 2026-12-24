use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::data_structures::graphs::{shortest_steps, StepGraph};

use super::machine_learning::parsing::panic_message;
use crate::world::{join, CoreWorld};

fn find(next_nodes: &[Vec<usize>], start: usize, goal: usize) -> Option<Vec<usize>> {
    let graph = StepGraph {
        node_count: next_nodes.len(),
        step_count: next_nodes[0].len(),
        start,
    };
    shortest_steps(
        graph,
        |node, step| next_nodes[node][step],
        |node| node == goal,
    )
}

#[given("the next nodes")]
fn next_nodes(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let parse_row = |row: &Vec<String>| {
        row.iter()
            .map(|cell| cell.parse().expect("every cell is a node"))
            .collect()
    };
    world.next_nodes = table.rows.iter().map(parse_row).collect();
}

#[when(expr = "I find the shortest steps from {int} to {int}")]
fn find_steps(world: &mut CoreWorld, start: usize, goal: usize) {
    world.text = find(&world.next_nodes, start, goal).map_or("none".to_string(), join);
}

#[then(expr = "the shortest steps should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}

#[then(expr = "finding the shortest steps from {int} to {int} should fail with {string}")]
fn find_fails(world: &mut CoreWorld, start: usize, goal: usize, message: String) {
    let actual = panic_message(|| find(&world.next_nodes, start, goal));
    assert_eq!(actual, message);
}
