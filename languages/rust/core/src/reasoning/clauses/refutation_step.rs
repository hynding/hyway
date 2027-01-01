use super::Clause;

/// A clause that follows from two others.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RefutationStep {
    /// What follows.
    pub clause: Clause,
    /// Where the two are: the given clauses come first, then the steps.
    pub parents: (usize, usize),
}
