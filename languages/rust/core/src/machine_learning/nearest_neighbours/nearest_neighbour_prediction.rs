use super::nearest_neighbour_indices;
use crate::data_structures::arrays::most_frequent_index;
use crate::machine_learning::TrainingSet;

/// The label most of the `count` nearest samples have; of equally many, that of the nearest;
/// `getNearestNeighbourPrediction` in hyway/core.
///
/// # Panics
/// When the training set is unusable, or as [`nearest_neighbour_indices`] does.
#[must_use]
pub fn nearest_neighbour_prediction<'a, L: PartialEq>(
    training_set: TrainingSet<'a, L>,
    sample: &[f64],
    count: usize,
) -> &'a L {
    training_set.feature_count();
    let labels: Vec<&L> = nearest_neighbour_indices(training_set.samples, sample, count)
        .into_iter()
        .map(|index| &training_set.labels[index])
        .collect();
    labels[most_frequent_index(&labels).expect("a training set has a sample")]
}
