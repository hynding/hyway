use super::KMeansOptions;
use crate::assertions::assert_part_count;
use crate::data_structures::arrays::{random_item, weighted_index};
use crate::machine_learning::assert_samples;
use crate::math::geometry::{nearest_index, squared_distance};
use crate::math::linear_algebra::transposed_matrix;
use crate::math::random::Rng;
use crate::math::statistics::mean;

/// Samples in clusters, each around a center.
#[derive(Clone, Debug, PartialEq)]
pub struct KMeans {
    /// The mean of the samples of each cluster.
    pub centers: Vec<Vec<f64>>,
    /// The place in `centers` of each sample's cluster.
    pub clusters: Vec<usize>,
    /// The squared distance of every sample to its center, added up.
    pub cost: f64,
    /// Whether another round would change nothing.
    pub is_settled: bool,
}

impl KMeans {
    /// K-means: puts the samples in clusters, each around a center, so that they are as near to
    /// their centers as can be; `getKMeans` in hyway/core. Starts from samples drawn far apart
    /// (k-means++), then puts samples and centers right by turns until nothing changes. Another
    /// start may end better: the lowest cost wins.
    ///
    /// # Panics
    /// When the samples are unusable (see [`feature_count`](crate::machine_learning::feature_count)), or there are no clusters or more than
    /// samples ("cluster count must be between 1 and 3").
    pub fn new(samples: &[Vec<f64>], options: KMeansOptions, rng: &mut impl Rng) -> Self {
        assert_samples(samples);
        assert_part_count(options.cluster_count, samples.len(), "cluster count");
        let mut centers = first_centers(samples, options.cluster_count, rng);
        let mut clusters = clusters_around(samples, &centers);
        let mut is_settled = false;
        for _ in 0..options.max_rounds {
            centers = moved_centers(samples, centers, &clusters);
            let next = clusters_around(samples, &centers);
            is_settled = next == clusters;
            clusters = next;
            if is_settled {
                break;
            }
        }
        let pairs = samples.iter().zip(&clusters);
        let cost = pairs.fold(0.0, |sum, (sample, &cluster)| {
            sum + squared_distance(sample, &centers[cluster])
        });
        Self {
            centers,
            clusters,
            cost,
            is_settled,
        }
    }
}

/// Samples to start from, far apart: each next one the likelier, the further from those so far.
fn first_centers(samples: &[Vec<f64>], count: usize, rng: &mut impl Rng) -> Vec<Vec<f64>> {
    let first = random_item(samples, rng).expect("there is at least one sample");
    let mut centers = vec![first.clone()];
    let mut distances = vec![f64::INFINITY; samples.len()];
    while let Some(newest) = centers.last().filter(|_| centers.len() < count) {
        for (distance, sample) in distances.iter_mut().zip(samples) {
            *distance = distance.min(squared_distance(sample, newest));
        }
        // With every sample on a center already, the first one serves again.
        let next = weighted_index(&distances, rng).unwrap_or(0);
        centers.push(samples[next].clone());
    }
    centers
}

fn clusters_around(samples: &[Vec<f64>], centers: &[Vec<f64>]) -> Vec<usize> {
    samples
        .iter()
        .map(|sample| nearest_index(centers, sample).expect("there is at least one center"))
        .collect()
}

/// Each center in the middle of its samples; one without any stays where it is.
fn moved_centers(
    samples: &[Vec<f64>],
    centers: Vec<Vec<f64>>,
    clusters: &[usize],
) -> Vec<Vec<f64>> {
    let mut groups: Vec<Vec<Vec<f64>>> = vec![Vec::new(); centers.len()];
    for (sample, &cluster) in samples.iter().zip(clusters) {
        groups[cluster].push(sample.clone());
    }
    let moved = centers.into_iter().zip(&groups).map(|(center, group)| {
        if group.is_empty() {
            return center;
        }
        let features = transposed_matrix(group);
        features.iter().map(|values| mean(values)).collect()
    });
    moved.collect()
}
