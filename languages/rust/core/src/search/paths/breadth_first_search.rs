use super::arrival::search_result;
use super::best_first_arrivals::best_first_arrivals;
use super::{SearchGraph, SearchResult, WeightedEdge};
use crate::math::count_as_number;

/// Looks at every node as many edges from the start before any that is further, so its path has the
/// fewest edges, whatever they cost. `shortest_steps` is quicker where every node has the same steps.
///
/// # Panics
/// When the start or an edge is outside the graph, or an edge costs less than 0.
pub fn breadth_first_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
) -> SearchResult {
    let arrivals = best_first_arrivals(graph, |arrival| count_as_number(arrival.depth));
    search_result(&arrivals, &graph.is_goal)
}
