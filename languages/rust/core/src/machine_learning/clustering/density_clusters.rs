use super::DensityOptions;
use crate::assertions::{assert_at_least, assert_positive};
use crate::machine_learning::assert_samples;
use crate::math::geometry::squared_distance;

/// DBSCAN: crowds of samples, of any shape and number; `getDensityClusters` in hyway/core. Gives the
/// cluster of each sample, numbered in order of appearance, or `None` for one that stands alone. A
/// sample on the edge of two crowds belongs to the first.
///
/// # Panics
/// When the samples are unusable (see [`feature_count`](crate::machine_learning::feature_count)), the radius is not above 0 ("radius must be
/// above 0") or `min_samples` is 0 ("min samples must be a whole number of at least 1").
#[must_use]
pub fn density_clusters(samples: &[Vec<f64>], options: DensityOptions) -> Vec<Option<usize>> {
    assert_samples(samples);
    assert_positive(options.radius, "radius");
    assert_at_least(options.min_samples, 1, "min samples");
    let mut crowds = Crowds {
        samples,
        options,
        clusters: vec![None; samples.len()],
    };
    let mut cluster_count = 0;
    for start in 0..samples.len() {
        if crowds.clusters[start].is_none() && crowds.fill(start, cluster_count) {
            cluster_count += 1;
        }
    }
    crowds.clusters
}

struct Crowds<'a> {
    samples: &'a [Vec<f64>],
    options: DensityOptions,
    clusters: Vec<Option<usize>>,
}

impl Crowds<'_> {
    /// The samples near the one at `index`, itself included, or none when they make no crowd.
    fn crowd_at(&self, index: usize) -> Vec<usize> {
        let reach = self.options.radius * self.options.radius;
        let sample = &self.samples[index];
        let near: Vec<usize> = (0..self.samples.len())
            .filter(|&other| squared_distance(sample, &self.samples[other]) <= reach)
            .collect();
        if near.len() < self.options.min_samples {
            return Vec::new();
        }
        near
    }

    /// Puts all that can be reached from `start` in one cluster. Gives whether a crowd is there.
    fn fill(&mut self, start: usize, cluster: usize) -> bool {
        let mut reached = vec![start];
        let mut is_crowd = false;
        while let Some(index) = reached.pop() {
            let mut crowd = self.crowd_at(index);
            is_crowd |= !crowd.is_empty();
            crowd.retain(|&other| self.clusters[other].is_none());
            for &other in &crowd {
                self.clusters[other] = Some(cluster);
            }
            reached.append(&mut crowd);
        }
        is_crowd
    }
}
