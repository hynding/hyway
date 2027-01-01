use super::arrival::search_result;
use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, SearchResult, WeightedEdge};

/// Goes on from the node whose cost so far and estimated cost to a goal add up to the least. Its path
/// costs the least when `estimate` is never more than the true cost, and never falls along an edge by
/// more than the edge costs; the closer to the truth it is, the fewer nodes the search looks at.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn a_star_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
    estimate: impl Fn(usize) -> f64,
) -> SearchResult {
    let arrivals = best_first_arrivals(graph, |arrival| arrival.cost + estimate(arrival.node));
    search_result(&arrivals, &graph.is_goal)
}
