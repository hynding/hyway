use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::machine_learning::decision_trees::{gini_impurity, DecisionTree, TrainingSet};

use super::parsing::{
    panic_message, parse_decision_tree_options, parse_list, parse_numbers, parse_training_set,
    tree_text,
};
use crate::world::CoreWorld;

const TOLERANCE: f64 = 1e-9;

/// Grows a decision tree from the scenario's training set, options and random.
fn grow(world: &mut CoreWorld) -> DecisionTree<String> {
    let options = parse_decision_tree_options(&world.data_formats.options);
    let state = &mut world.machine_learning;
    let training_set = TrainingSet {
        samples: &state.samples,
        labels: &state.labels,
    };
    DecisionTree::new(training_set, options, &mut state.rng)
}

/// The scenario's decision tree; fails when no step grew one.
fn tree(world: &CoreWorld) -> &DecisionTree<String> {
    world
        .machine_learning
        .tree
        .as_ref()
        .expect("decision tree is missing")
}

#[given("the training set")]
fn training_set(world: &mut CoreWorld, step: &Step) {
    let (samples, labels) = parse_training_set(step);
    world.machine_learning.samples = samples;
    world.machine_learning.labels = labels;
}

#[given("the training set has an extra label")]
fn extra_label(world: &mut CoreWorld) {
    world.machine_learning.labels.push("extra".into());
}

#[given("a sample with one feature too few")]
fn short_sample(world: &mut CoreWorld) {
    let state = &mut world.machine_learning;
    let short = state.samples[0][1..].to_vec();
    state.samples.push(short);
    let label = state.labels[0].clone();
    state.labels.push(label);
}

#[then(expr = "the gini impurity of {string} should be about {float}")]
fn gini(_: &mut CoreWorld, labels: String, expected: f64) {
    assert!((gini_impurity(&parse_list(&labels)) - expected).abs() < TOLERANCE);
}

#[when("I grow a decision tree")]
fn grow_tree(world: &mut CoreWorld) {
    world.machine_learning.tree = Some(grow(world));
}

#[then(expr = "the decision tree should be {string}")]
fn tree_is(world: &mut CoreWorld, expected: String) {
    assert_eq!(tree_text(tree(world)), expected);
}

#[then(expr = "the decision tree should predict {string} for {string}")]
fn predicts(world: &mut CoreWorld, expected: String, sample: String) {
    assert_eq!(tree(world).prediction(&parse_numbers(&sample)), &expected);
}

#[then(expr = "growing a decision tree should fail with {string}")]
fn grow_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| grow(world)), message);
}

#[then(expr = "predicting with the decision tree for {string} should fail with {string}")]
fn predict_fails(world: &mut CoreWorld, sample: String, message: String) {
    let sample = parse_numbers(&sample);
    let tree = tree(world);
    assert_eq!(panic_message(|| tree.prediction(&sample).clone()), message);
}
