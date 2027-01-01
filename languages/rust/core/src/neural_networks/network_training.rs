use crate::machine_learning::TrainingSet;

/// What a network is to learn.
#[derive(Clone, Debug)]
pub struct NetworkTraining<'a, N> {
    /// The network before it learns.
    pub network: &'a N,
    /// Samples, and what the outputs should be for each.
    pub training_set: TrainingSet<'a, Vec<f64>>,
}
