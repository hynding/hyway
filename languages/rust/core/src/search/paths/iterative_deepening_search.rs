use super::{FoundPath, SearchGraph, SearchResult, WeightedEdge};
use crate::assertions::assert_at_least;

/// The depth-first rounds of a search: what they may look at, and what they have looked at so far.
struct Rounds<'a, Edges, IsGoal, Estimate> {
    graph: &'a SearchGraph<Edges, IsGoal>,
    estimate: Estimate,
    max_visits: usize,
    /// The most a path of this round may cost, by estimate.
    bound: f64,
    /// The least that a path past the bound would cost, for the next round.
    next_bound: f64,
    visited: Vec<usize>,
    /// The nodes on the way to the one being looked at.
    way: Vec<usize>,
    is_on_way: Vec<bool>,
}

impl<Edges, IsGoal, Estimate> Rounds<'_, Edges, IsGoal, Estimate>
where
    Edges: Fn(usize) -> Vec<WeightedEdge>,
    IsGoal: Fn(usize) -> bool,
    Estimate: Fn(usize) -> f64,
{
    /// What the way to a goal through `node` costs, or `None` when the round finds none. The goal's
    /// nodes stay on the way.
    fn goal_cost(&mut self, node: usize, cost: f64) -> Option<f64> {
        let total = cost + (self.estimate)(node);
        if total > self.bound {
            self.next_bound = self.next_bound.min(total);
            return None;
        }
        if self.visited.len() >= self.max_visits {
            return None;
        }
        self.visited.push(node);
        self.way.push(node);
        if (self.graph.is_goal)(node) {
            return Some(cost);
        }
        self.is_on_way[node] = true;
        for edge in self.graph.checked_edges(node) {
            if self.is_on_way[edge.node] {
                continue;
            }
            let found = self.goal_cost(edge.node, cost + edge.cost);
            if found.is_some() {
                return found;
            }
        }
        self.is_on_way[node] = false;
        self.way.pop();
        None
    }
}

/// Iterative deepening A* (IDA*): depth-first rounds, each allowed the least cost the last one fell
/// short by. It finds what A* does and remembers only the way it is on, but looks at nodes again and
/// again, so it suits puzzles with few ways to one place. Gives up after `max_visits` looks in all.
///
/// # Panics
/// When `max_visits` is 0 ("max visits must be a whole number of at least 1"), the start or an edge
/// is outside the graph, or an edge costs less than 0.
pub fn iterative_deepening_search(
    graph: &SearchGraph<impl Fn(usize) -> Vec<WeightedEdge>, impl Fn(usize) -> bool>,
    estimate: impl Fn(usize) -> f64,
    max_visits: usize,
) -> SearchResult {
    assert_at_least(max_visits, 1, "max visits");
    let start = graph.checked_start();
    let mut rounds = Rounds {
        graph,
        max_visits,
        bound: estimate(start),
        next_bound: f64::INFINITY,
        estimate,
        visited: Vec::new(),
        way: Vec::new(),
        is_on_way: vec![false; graph.node_count],
    };
    while rounds.bound < f64::INFINITY && rounds.visited.len() < max_visits {
        if let Some(cost) = rounds.goal_cost(start, 0.0) {
            let nodes = rounds.way;
            return SearchResult {
                path: Some(FoundPath { nodes, cost }),
                visited: rounds.visited,
            };
        }
        rounds.bound = std::mem::replace(&mut rounds.next_bound, f64::INFINITY);
    }
    SearchResult {
        path: None,
        visited: rounds.visited,
    }
}
