use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::machine_learning::isolation_forests::{average_path_length, IsolationForest};

use super::parsing::{
    isolation_tree_text, panic_message, parse_isolation_forest_options, parse_numbers,
    parse_samples,
};
use crate::world::CoreWorld;

const TOLERANCE: f64 = 1e-6;

/// Grows an isolation forest from the scenario's samples, options and random.
fn grow(world: &mut CoreWorld) -> IsolationForest {
    let options = parse_isolation_forest_options(&world.data_formats.options);
    let state = &mut world.machine_learning;
    IsolationForest::new(&state.samples, options, &mut state.rng)
}

/// The scenario's isolation forest; fails when no step grew one.
fn forest(world: &CoreWorld) -> &IsolationForest {
    world
        .machine_learning
        .isolation_forest
        .as_ref()
        .expect("isolation forest is missing")
}

/// The anomaly score of a sample written "1,2".
fn score(world: &CoreWorld, sample: &str) -> f64 {
    forest(world).anomaly_score(&parse_numbers(sample))
}

#[given("the samples")]
fn samples(world: &mut CoreWorld, step: &Step) {
    world.machine_learning.samples = parse_samples(step);
}

#[then(expr = "the average path length of {int} should be about {float}")]
fn average_path_length_about(_: &mut CoreWorld, size: usize, expected: f64) {
    assert!((average_path_length(size) - expected).abs() < TOLERANCE);
}

#[when("I grow an isolation forest")]
fn grow_forest(world: &mut CoreWorld) {
    world.machine_learning.isolation_forest = Some(grow(world));
}

#[then(expr = "isolation tree {int} should be {string}")]
fn tree_is(world: &mut CoreWorld, position: usize, expected: String) {
    assert_eq!(
        isolation_tree_text(&forest(world).trees[position - 1]),
        expected
    );
}

#[then(expr = "the path length of {string} in isolation tree {int} should be about {float}")]
fn path_length_about(world: &mut CoreWorld, sample: String, position: usize, expected: f64) {
    let length = forest(world).trees[position - 1].path_length(&parse_numbers(&sample));
    assert!((length - expected).abs() < TOLERANCE);
}

#[then(expr = "the anomaly score of {string} should be about {float}")]
fn score_about(world: &mut CoreWorld, sample: String, expected: f64) {
    let score = score(world, &sample);
    assert!((score - expected).abs() < TOLERANCE, "score {score}");
}

#[then(expr = "the anomaly score of {string} should be above {float}")]
fn score_above(world: &mut CoreWorld, sample: String, bound: f64) {
    let score = score(world, &sample);
    assert!(score > bound, "score {score}");
}

#[then(expr = "the anomaly score of {string} should be below {float}")]
fn score_below(world: &mut CoreWorld, sample: String, bound: f64) {
    let score = score(world, &sample);
    assert!(score < bound, "score {score}");
}

#[then(expr = "the isolation forest should have {int} trees and a sample size of {int}")]
fn shape(world: &mut CoreWorld, tree_count: usize, sample_size: usize) {
    let forest = forest(world);
    assert_eq!(forest.trees.len(), tree_count);
    assert_eq!(forest.sample_size, sample_size);
}

#[then(expr = "growing an isolation forest should fail with {string}")]
fn grow_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| grow(world)), message);
}

#[then(expr = "scoring the sample {string} should fail with {string}")]
fn score_fails(world: &mut CoreWorld, sample: String, message: String) {
    let forest = forest(world);
    let sample = parse_numbers(&sample);
    assert_eq!(panic_message(|| forest.anomaly_score(&sample)), message);
}
