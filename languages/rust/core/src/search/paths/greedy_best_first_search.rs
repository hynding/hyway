use super::arrival::search_result;
use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, SearchResult, WeightedEdge};

/// Goes on from the node that `estimate` puts closest to a goal, whatever it cost to get there:
/// often quick, and its path may cost more than it has to.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn greedy_best_first_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
    estimate: impl Fn(usize) -> f64,
) -> SearchResult {
    let arrivals = best_first_arrivals(graph, |arrival| estimate(arrival.node));
    search_result(&arrivals, &graph.is_goal)
}
