/// A node's samples being handed from above a threshold to below it, from the lowest value up.
pub(crate) trait SplitSweep {
    /// Hands one more sample, by its index in the training set, to the lower side.
    fn move_below(&mut self, index: usize);

    /// How mixed the two sides are now, each counted by its share of the samples.
    fn impurity(&self) -> f64;
}
