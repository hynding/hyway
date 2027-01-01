use super::arrival::Arrival;
use super::{SearchGraph, WeightedEdge};
use crate::data_structures::queues::PriorityQueue;

/// The first arrival at each node, in the order the search looks at them, up to the first goal.
/// It always goes on from the arrival of the lowest priority, the earliest found of equal ones, so
/// the priority alone makes it a breadth-first, depth-first, lowest-cost or A* search.
pub(super) fn best_first_arrivals(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
    priority: impl Fn(&Arrival) -> f64,
) -> Vec<Arrival> {
    let mut arrivals = Vec::new();
    let mut frontier = PriorityQueue::new();
    frontier.add(Arrival::at_start(graph.checked_start()), 0.0);
    let mut seen = vec![false; graph.node_count];
    while let Some(place) = frontier.take_first() {
        if seen[place.node] {
            continue;
        }
        seen[place.node] = true;
        arrivals.push(place);
        if (graph.is_goal)(place.node) {
            return arrivals;
        }
        for edge in graph.checked_edges(place.node) {
            if !seen[edge.node] {
                let next = place.along(edge, arrivals.len() - 1);
                frontier.add(next, priority(&next));
            }
        }
    }
    arrivals
}
