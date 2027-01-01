use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, WeightedEdge};

/// Dijkstra's algorithm: the least it costs to get from the start to each node, by node, and `None`
/// for a node it does not reach. It ends at the first goal, so a graph without one gives every node.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn lowest_costs(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
) -> Vec<Option<f64>> {
    let mut costs = vec![None; graph.node_count];
    for arrival in best_first_arrivals(graph, |arrival| arrival.cost) {
        costs[arrival.node] = Some(arrival.cost);
    }
    costs
}
