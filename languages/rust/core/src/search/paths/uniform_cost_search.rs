use super::arrival::search_result;
use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, SearchResult, WeightedEdge};

/// Looks at the nodes from the cheapest to reach to the dearest, so its path costs the least.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn uniform_cost_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
) -> SearchResult {
    let arrivals = best_first_arrivals(graph, |arrival| arrival.cost);
    search_result(&arrivals, &graph.is_goal)
}
