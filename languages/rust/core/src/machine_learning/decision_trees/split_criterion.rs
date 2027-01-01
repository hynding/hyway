use super::split_sweep::SplitSweep;

/// What a tree grows by: what a leaf says, and how mixed the samples of a node are.
pub(crate) trait SplitCriterion {
    /// What a leaf says.
    type Label;

    /// The label of a leaf that holds the samples at `indices`.
    fn label(&self, indices: &[usize]) -> Self::Label;

    /// How mixed the samples at `indices` are; 0 when they are all alike.
    fn impurity(&self, indices: &[usize]) -> f64;

    /// A sweep over the samples at `indices`, which are all above the threshold at first.
    fn sweep(&self, indices: &[usize]) -> impl SplitSweep;
}
