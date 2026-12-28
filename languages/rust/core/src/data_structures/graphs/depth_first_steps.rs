use std::collections::HashSet;
use std::hash::Hash;
use std::vec::IntoIter;

use super::DepthFirstRules;

/// A node on the way from the start, and the steps from it that are still to be tried.
struct Place<Node, Step> {
    node: Node,
    untried: IntoIter<Step>,
}

/// Steps from the start to a goal, found by following each step as far as it leads before trying
/// the next, or `None` when there are none or the search has looked at `max_nodes` nodes. Empty
/// when the start is a goal, and not always the fewest.
pub fn depth_first_steps<Node: Clone, Step: Copy, Key: Eq + Hash>(
    start: &Node,
    max_nodes: usize,
    rules: &DepthFirstRules<
        impl Fn(&Node) -> Vec<Step>,
        impl Fn(&Node, Step) -> Node,
        impl Fn(&Node) -> bool,
        impl Fn(&Node) -> Key,
    >,
) -> Option<Vec<Step>> {
    if (rules.is_goal)(start) {
        return Some(Vec::new());
    }
    let mut seen = HashSet::from([(rules.key)(start)]);
    let mut way = vec![Place {
        node: start.clone(),
        untried: (rules.steps)(start).into_iter(),
    }];
    let mut steps = Vec::new();
    while let Some(place) = way.last_mut() {
        let Some(step) = place.untried.next() else {
            way.pop();
            steps.pop();
            continue;
        };
        let node = (rules.next_node)(&place.node, step);
        if (rules.is_goal)(&node) {
            steps.push(step);
            return Some(steps);
        }
        let key = (rules.key)(&node);
        if seen.contains(&key) {
            continue;
        }
        if seen.len() >= max_nodes {
            return None;
        }
        seen.insert(key);
        steps.push(step);
        let untried = (rules.steps)(&node).into_iter();
        way.push(Place { node, untried });
    }
    None
}
