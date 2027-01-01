/// A way through a graph, from the start to a goal.
#[derive(Clone, Debug, PartialEq)]
pub struct FoundPath {
    /// The nodes on the way, the start and the goal included.
    pub nodes: Vec<usize>,
    /// What all its edges cost together.
    pub cost: f64,
}
