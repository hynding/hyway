use crate::assertions::assert_at_least;
use crate::math::geometry::euclidean_distance;

/// The places of the `count` samples nearest to `sample`, the nearest first, the first of equals;
/// `getNearestNeighbourIndices` in hyway/core.
///
/// # Panics
/// When `count` is 0 ("count must be a whole number of at least 1") or a sample has another number
/// of features ("points must have the same number of coordinates").
#[must_use]
pub fn nearest_neighbour_indices(samples: &[Vec<f64>], sample: &[f64], count: usize) -> Vec<usize> {
    assert_at_least(count, 1, "count");
    let others = samples.iter().enumerate();
    let mut distances: Vec<(usize, f64)> = others
        .map(|(index, other)| (index, euclidean_distance(other, sample)))
        .collect();
    distances.sort_by(|(_, distance), (_, other)| distance.total_cmp(other));
    distances.truncate(count);
    distances.into_iter().map(|(index, _)| index).collect()
}
