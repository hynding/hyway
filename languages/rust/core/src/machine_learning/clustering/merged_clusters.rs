use super::ClusterMerge;
use crate::assertions::assert_part_count;
use crate::machine_learning::label_indices;

/// The cluster of each sample when only as many of the merges are made as leave `cluster_count`
/// clusters, numbered in order of appearance; `getMergedClusters` in hyway/core.
///
/// # Panics
/// When there are to be no clusters or more than samples, with "cluster count must be between 1
/// and 3".
#[must_use]
pub fn merged_clusters(merges: &[ClusterMerge], cluster_count: usize) -> Vec<usize> {
    let sample_count = merges.len() + 1;
    assert_part_count(cluster_count, sample_count, "cluster count");
    let made = &merges[..sample_count - cluster_count];
    // From the last merge back, each cluster learns which one it ended up in.
    let mut ends: Vec<usize> = (0..sample_count + made.len()).collect();
    for (place, merge) in made.iter().enumerate().rev() {
        let end = ends[sample_count + place];
        ends[merge.first] = end;
        ends[merge.second] = end;
    }
    label_indices(&ends[..sample_count]).1
}
