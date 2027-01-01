mod feature_count;
mod label_indices;
mod training_set;

/// Trees grown one after another, each on what those before it got wrong.
pub mod boosting;
/// Trees that split on one feature at a time, for labels and for numbers.
pub mod decision_trees;
/// Anomaly scores from trees of random splits.
pub mod isolation_forests;
/// Sums of weighted features, for numbers and for labels.
pub mod linear_models;
/// Labels by what is usual for the samples of each.
pub mod naive_bayes;
/// Labels by the most alike samples.
pub mod nearest_neighbours;
/// Votes of decision trees grown on bootstrap samples.
pub mod random_forests;
/// The widest gap between two labels.
pub mod support_vector_machines;

pub use feature_count::feature_count;
pub(crate) use label_indices::label_indices;
pub use training_set::TrainingSet;
