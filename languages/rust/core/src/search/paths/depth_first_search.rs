use super::arrival::search_result;
use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, SearchResult, WeightedEdge};
use crate::math::count_as_number;

/// Follows each edge as far as it leads before trying the next. Its path is the first it comes to,
/// often neither short nor cheap. `depth_first_steps` is for nodes that cannot be numbered.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn depth_first_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
) -> SearchResult {
    let arrivals = best_first_arrivals(graph, |arrival| -count_as_number(arrival.depth));
    search_result(&arrivals, &graph.is_goal)
}
