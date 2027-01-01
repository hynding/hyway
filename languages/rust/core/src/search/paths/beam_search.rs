use super::arrival::{search_result, Arrival};
use super::{SearchGraph, SearchResult, WeightedEdge};
use crate::assertions::assert_at_least;

/// A breadth-first search that keeps only the `beam_width` nodes of each round that `estimate` puts
/// closest to a goal. It looks at few nodes, and may miss the best path or every path.
///
/// # Panics
/// When `beam_width` is 0 ("beam width must be a whole number of at least 1"), the start or an edge
/// is outside the graph, or an edge costs less than 0.
pub fn beam_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
    estimate: impl Fn(usize) -> f64,
    beam_width: usize,
) -> SearchResult {
    assert_at_least(beam_width, 1, "beam width");
    let start = graph.checked_start();
    let mut seen = vec![false; graph.node_count];
    seen[start] = true;
    let mut arrivals: Vec<Arrival> = Vec::new();
    let mut beam = vec![Arrival::at_start(start)];
    while !beam.is_empty() {
        let mut next = Vec::new();
        for place in beam {
            arrivals.push(place);
            if (graph.is_goal)(place.node) {
                return search_result(&arrivals, &graph.is_goal);
            }
            let edges = graph.checked_edges(place.node).into_iter();
            let new_edges = edges.filter(|edge| !std::mem::replace(&mut seen[edge.node], true));
            next.extend(new_edges.map(|edge| {
                let arrival = place.along(edge, arrivals.len() - 1);
                (estimate(edge.node), arrival)
            }));
        }
        next.sort_by(|(estimate, _), (other, _)| estimate.total_cmp(other));
        let promising = next.into_iter().take(beam_width);
        beam = promising.map(|(_, arrival)| arrival).collect();
    }
    search_result(&arrivals, &graph.is_goal)
}
