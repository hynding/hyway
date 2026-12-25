/// A graph of numbered nodes, each left by the same numbered steps.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct StepGraph {
    /// Nodes, numbered from 0.
    pub node_count: usize,
    /// Steps that leave each node, numbered from 0.
    pub step_count: usize,
    /// The node the search starts from.
    pub start: usize,
}
