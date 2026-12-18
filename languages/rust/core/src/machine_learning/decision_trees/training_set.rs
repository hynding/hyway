/// Samples to learn from (each a list of feature values) and the label of each sample, in the same order.
#[derive(Debug)]
pub struct TrainingSet<'a, L> {
    /// Feature values, one list per sample.
    pub samples: &'a [Vec<f64>],
    /// The label of each sample.
    pub labels: &'a [L],
}

// Written by hand: derive would require `L: Copy`, but only the borrowed slices are copied.
impl<L> Clone for TrainingSet<'_, L> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<L> Copy for TrainingSet<'_, L> {}
