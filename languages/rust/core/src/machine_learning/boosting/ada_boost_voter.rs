use crate::machine_learning::decision_trees::DecisionTree;

/// A small tree that votes.
#[derive(Clone, Debug, PartialEq)]
pub struct AdaBoostVoter<L> {
    /// What it votes by.
    pub tree: DecisionTree<L>,
    /// How much its vote counts: the more, the more often it is right.
    pub say: f64,
}
