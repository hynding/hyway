use std::collections::VecDeque;

use super::StepGraph;

/// How a breadth-first search reached a node: from which one, and by which step.
#[derive(Clone, Copy)]
struct Reached {
    previous: usize,
    step: usize,
}

fn traced_steps(reached: &[Option<Reached>], end: usize) -> Vec<usize> {
    let mut traced = Vec::new();
    let mut node = end;
    while let Some(way) = reached[node].filter(|way| way.previous != node) {
        traced.push(way.step);
        node = way.previous;
    }
    traced.reverse();
    traced
}

/// The fewest steps from the graph's start to a goal, or `None` when none can be reached; empty
/// when the start is a goal. `next_node` says where a step leads, and gives the node itself for a
/// step that leads nowhere. Of two equally short ways, the one with the lower step first wins.
///
/// # Panics
/// When the start or a next node is outside the graph, with "node 9 is outside a graph of 4 nodes".
pub fn shortest_steps(
    graph: StepGraph,
    next_node: impl Fn(usize, usize) -> usize,
    is_goal: impl Fn(usize) -> bool,
) -> Option<Vec<usize>> {
    let StepGraph {
        node_count,
        step_count,
        start,
    } = graph;
    let require_node = |node: usize| {
        assert!(
            node < node_count,
            "node {node} is outside a graph of {node_count} nodes"
        );
        node
    };
    if is_goal(require_node(start)) {
        return Some(Vec::new());
    }
    let mut reached = vec![None; node_count];
    reached[start] = Some(Reached {
        previous: start,
        step: 0,
    });
    let mut queue = VecDeque::from([start]);
    while let Some(node) = queue.pop_front() {
        for step in 0..step_count {
            let next = require_node(next_node(node, step));
            if reached[next].is_some() {
                continue;
            }
            reached[next] = Some(Reached {
                previous: node,
                step,
            });
            if is_goal(next) {
                return Some(traced_steps(&reached, next));
            }
            queue.push_back(next);
        }
    }
    None
}
