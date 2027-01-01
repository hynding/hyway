use super::{ClusterLinkage, ClusterMerge};
use crate::machine_learning::assert_samples;
use crate::math::count_as_number;
use crate::math::geometry::euclidean_distance;

/// Hierarchical clustering: starts with each sample on its own and joins the two nearest clusters,
/// over and over, until one is left; `getClusterMerges` in hyway/core. Gives the merges in order;
/// [`merged_clusters`](super::merged_clusters) cuts them off at a number of clusters.
///
/// # Panics
/// When the samples are unusable, see [`feature_count`](crate::machine_learning::feature_count).
#[must_use]
pub fn cluster_merges(samples: &[Vec<f64>], linkage: ClusterLinkage) -> Vec<ClusterMerge> {
    assert_samples(samples);
    let mut clusters: Vec<Cluster> = (0..samples.len())
        .map(|number| Cluster {
            number,
            size: 1,
            distances: samples[..number]
                .iter()
                .map(|other| euclidean_distance(&samples[number], other))
                .collect(),
        })
        .collect();
    (samples.len()..2 * samples.len() - 1)
        .map(|number| merge_nearest(&mut clusters, linkage, number))
        .collect()
}

/// A cluster that has not been merged yet.
struct Cluster {
    number: usize,
    size: usize,
    /// How far it is from each cluster before it in the list.
    distances: Vec<f64>,
}

/// Joins the two nearest clusters into the one called `number`.
fn merge_nearest(
    clusters: &mut Vec<Cluster>,
    linkage: ClusterLinkage,
    number: usize,
) -> ClusterMerge {
    let (first, second) = nearest_pair(clusters);
    let sizes = [first, second].map(|place| count_as_number(clusters[place].size));
    let distances = (0..clusters.len())
        .filter(|place| ![first, second].contains(place))
        .map(|place| {
            let apart = |other: usize| clusters[place.max(other)].distances[place.min(other)];
            linkage.linked_distance((apart(first), sizes[0]), (apart(second), sizes[1]))
        })
        .collect();
    let removed = clusters.remove(second);
    let first_removed = clusters.remove(first);
    for cluster in &mut clusters[first..] {
        // Those between the two are only behind the first.
        if cluster.distances.len() > second {
            cluster.distances.remove(second);
        }
        cluster.distances.remove(first);
    }
    let size = first_removed.size + removed.size;
    // The new cluster goes last, so the list stays in order of number.
    clusters.push(Cluster {
        number,
        size,
        distances,
    });
    ClusterMerge {
        first: first_removed.number,
        second: removed.number,
        distance: removed.distances[first],
        size,
    }
}

/// The places of the two nearest clusters, the earlier first; the first of equals.
fn nearest_pair(clusters: &[Cluster]) -> (usize, usize) {
    let mut nearest = (0, 1);
    let mut least = f64::INFINITY;
    for (second, cluster) in clusters.iter().enumerate() {
        for (first, &distance) in cluster.distances.iter().enumerate() {
            if distance < least {
                nearest = (first, second);
                least = distance;
            }
        }
    }
    nearest
}
