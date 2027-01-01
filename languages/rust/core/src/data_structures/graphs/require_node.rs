/// The node, when a graph of `node_count` nodes has it; otherwise panics with "node 9 is outside a
/// graph of 4 nodes".
pub(crate) fn require_node(node: usize, node_count: usize) -> usize {
    assert!(
        node < node_count,
        "node {node} is outside a graph of {node_count} nodes"
    );
    node
}
