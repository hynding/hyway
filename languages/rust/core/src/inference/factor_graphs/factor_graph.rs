use super::Factor;

/// Variables, and what is known about which of their states go together.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct FactorGraph {
    /// How many states each variable has.
    pub state_counts: Vec<usize>,
    /// What is known.
    pub factors: Vec<Factor>,
}
