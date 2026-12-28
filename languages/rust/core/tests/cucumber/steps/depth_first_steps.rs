use cucumber::{then, when};
use hyway_core::data_structures::graphs::{depth_first_steps, DepthFirstRules};

use crate::world::{join, CoreWorld};

fn find(next_nodes: &[Vec<usize>], ends: (usize, usize), max_nodes: usize) -> Option<Vec<usize>> {
    let (start, goal) = ends;
    let rules = DepthFirstRules {
        steps: |&node: &usize| (0..next_nodes[node].len()).collect(),
        next_node: |&node: &usize, step: usize| next_nodes[node][step],
        is_goal: |&node: &usize| node == goal,
        key: |&node: &usize| node,
    };
    depth_first_steps(&start, max_nodes, &rules)
}

#[when(expr = "I search depth first from {int} to {int} through at most {int} nodes")]
fn search(world: &mut CoreWorld, start: usize, goal: usize, max_nodes: usize) {
    let steps = find(&world.next_nodes, (start, goal), max_nodes);
    world.text = steps.map_or("none".to_string(), join);
}

#[then(expr = "the depth first steps should be {string}")]
fn result(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.text, expected);
}
