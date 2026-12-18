use cucumber::{then, when};
use hyway_core::machine_learning::decision_trees::TrainingSet;
use hyway_core::machine_learning::random_forests::RandomForest;

use super::parsing::{panic_message, parse_numbers, parse_random_forest_options, tree_text};
use crate::world::CoreWorld;

/// Grows a random forest from the scenario's training set, options and random.
fn grow(world: &mut CoreWorld) -> RandomForest<String> {
    let options = parse_random_forest_options(&world.data_formats.options);
    let state = &mut world.machine_learning;
    let training_set = TrainingSet {
        samples: &state.samples,
        labels: &state.labels,
    };
    RandomForest::new(training_set, options, &mut state.rng)
}

/// The scenario's random forest; fails when no step grew one.
fn forest(world: &CoreWorld) -> &RandomForest<String> {
    world
        .machine_learning
        .forest
        .as_ref()
        .expect("random forest is missing")
}

#[when("I grow a random forest")]
fn grow_forest(world: &mut CoreWorld) {
    world.machine_learning.forest = Some(grow(world));
}

#[then(expr = "the random forest should have {int} trees")]
fn tree_count(world: &mut CoreWorld, count: usize) {
    assert_eq!(forest(world).trees.len(), count);
}

#[then(expr = "random forest tree {int} should be {string}")]
fn tree_is(world: &mut CoreWorld, position: usize, expected: String) {
    assert_eq!(tree_text(&forest(world).trees[position - 1]), expected);
}

#[then(expr = "the random forest votes for {string} should be {string}")]
fn votes(world: &mut CoreWorld, sample: String, expected: String) {
    let votes = forest(world).votes(&parse_numbers(&sample));
    let text: Vec<&str> = votes.iter().map(|vote| vote.as_str()).collect();
    assert_eq!(text.join(","), expected);
}

#[then(expr = "the random forest should predict {string} for {string}")]
fn predicts(world: &mut CoreWorld, expected: String, sample: String) {
    assert_eq!(forest(world).prediction(&parse_numbers(&sample)), &expected);
}

#[then(expr = "growing a random forest should fail with {string}")]
fn grow_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| grow(world)), message);
}
