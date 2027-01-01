use super::WeightedEdge;
use crate::data_structures::graphs::require_node;

/// A graph of numbered nodes to search for a way from its start to a goal. Its edges are asked for
/// as the search comes to a node, so a puzzle whose places can be numbered never has to be built.
#[derive(Clone, Copy, Debug)]
pub struct SearchGraph<Edges, IsGoal> {
    /// Nodes, numbered from 0.
    pub node_count: usize,
    /// The node the search starts from.
    pub start: usize,
    /// The edges that leave a node. Of two equally good ones, a search follows the first.
    pub edges: Edges,
    /// Whether a node ends the search.
    pub is_goal: IsGoal,
}

impl<Edges: Fn(usize) -> Vec<WeightedEdge>, IsGoal: Fn(usize) -> bool> SearchGraph<Edges, IsGoal> {
    /// The start, which must be in the graph.
    pub(super) fn checked_start(&self) -> usize {
        require_node(self.start, self.node_count)
    }

    /// The edges that leave `node`. Panics when one leads outside the graph or costs less than 0,
    /// which no search here allows for.
    pub(super) fn checked_edges(&self, node: usize) -> Vec<WeightedEdge> {
        let edges = (self.edges)(node);
        for edge in &edges {
            require_node(edge.node, self.node_count);
            assert!(
                edge.cost >= 0.0,
                "the edge from node {node} to node {} must cost at least 0",
                edge.node
            );
        }
        edges
    }
}
