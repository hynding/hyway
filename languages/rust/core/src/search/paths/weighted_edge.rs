/// A way from one node of a graph to another, and what taking it costs.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WeightedEdge {
    /// The node it leads to.
    pub node: usize,
    /// At least 0.
    pub cost: f64,
}
