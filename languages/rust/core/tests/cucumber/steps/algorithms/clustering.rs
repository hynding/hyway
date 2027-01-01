use cucumber::{then, when};
use hyway_core::machine_learning::clustering::{
    cluster_merges, density_clusters, merged_clusters, ClusterLinkage, DensityOptions, KMeans,
    KMeansOptions,
};

use super::parsing::{matrix_text, parse_rows, rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::panic_message;
use crate::world::{join, CoreWorld};

fn parse_linkage(text: &str) -> ClusterLinkage {
    match text {
        "single" => ClusterLinkage::Single,
        "complete" => ClusterLinkage::Complete,
        "average" => ClusterLinkage::Average,
        other => panic!("unknown linkage {other:?}"),
    }
}

/// What a way to group samples gives, as texts by what they are.
type Grouping = Vec<(&'static str, String)>;

fn group(world: &mut CoreWorld, method: &str, samples: &str) -> Grouping {
    let samples = parse_rows(samples, ";");
    match method {
        "density" => group_by_density(world, &samples),
        "k means" => group_by_k_means(world, &samples),
        other => panic!("unknown method {other:?}"),
    }
}

fn group_by_density(world: &CoreWorld, samples: &[Vec<f64>]) -> Grouping {
    let rows = NumberOptions(&world.data_formats.options);
    let options = DensityOptions {
        radius: rows.number("radius", 1.0),
        min_samples: rows.count("min samples", 1),
    };
    let clusters = density_clusters(samples, options).into_iter();
    let texts = clusters.map(|cluster| cluster.map_or("none".into(), |place| place.to_string()));
    vec![("clusters", join(texts))]
}

fn group_by_k_means(world: &mut CoreWorld, samples: &[Vec<f64>]) -> Grouping {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = KMeansOptions::new(rows.count("cluster count", 1));
    let options = KMeansOptions {
        max_rounds: rows.count("max rounds", defaults.max_rounds),
        ..defaults
    };
    let means = KMeans::new(samples, options, &mut world.machine_learning.rng);
    vec![
        ("clusters", join(means.clusters)),
        ("centers", matrix_text(&means.centers)),
        ("cost", rounded_text(means.cost)),
    ]
}

#[when(expr = "I group {string} by {string}")]
fn group_samples(world: &mut CoreWorld, samples: String, method: String) {
    let grouping = group(world, &method, &samples);
    world.algorithms.keep(grouping);
}

#[then(expr = "the clusters should be {string}")]
fn clusters_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("clusters"), expected);
}

#[then(expr = "the centers should be {string}")]
fn centers_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("centers"), expected);
}

#[then(expr = "the clusters should cost {float}")]
fn clusters_cost(world: &mut CoreWorld, cost: f64) {
    assert_eq!(world.algorithms.result("cost"), rounded_text(cost));
}

#[then(expr = "grouping {string} by {string} should fail with {string}")]
fn grouping_fails(world: &mut CoreWorld, samples: String, method: String, message: String) {
    assert_eq!(panic_message(|| group(world, &method, &samples)), message);
}

#[when(expr = "I merge the clusters of {string} by {string} linkage")]
fn merge_clusters(world: &mut CoreWorld, samples: String, linkage: String) {
    world.algorithms.merges = cluster_merges(&parse_rows(&samples, ";"), parse_linkage(&linkage));
}

#[then(expr = "the merges should be {string}")]
fn merges_are(world: &mut CoreWorld, expected: String) {
    let merges = world.algorithms.merges.iter();
    let texts: Vec<String> = merges
        .map(|merge| {
            let distance = rounded_text(merge.distance);
            format!("{}+{} {distance} {}", merge.first, merge.second, merge.size)
        })
        .collect();
    assert_eq!(texts.join("; "), expected);
}

#[when(expr = "I keep {int} clusters")]
fn keep_clusters(world: &mut CoreWorld, cluster_count: usize) {
    let clusters = merged_clusters(&world.algorithms.merges, cluster_count);
    world.algorithms.keep([("clusters", join(clusters))]);
}

#[then(expr = "keeping {int} clusters should fail with {string}")]
fn keeping_fails(world: &mut CoreWorld, cluster_count: usize, message: String) {
    let merges = &world.algorithms.merges;
    assert_eq!(
        panic_message(|| merged_clusters(merges, cluster_count)),
        message
    );
}
