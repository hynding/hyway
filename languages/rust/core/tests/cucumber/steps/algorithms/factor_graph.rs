use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::inference::bayes::posterior;
use hyway_core::inference::factor_graphs::{BeliefOptions, Beliefs, Factor};

use super::parsing::{matrix_text, numbers_text, parse_counts, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn propagate(world: &mut CoreWorld) {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = BeliefOptions::default();
    let options = BeliefOptions {
        max_rounds: rows.count("max rounds", defaults.max_rounds),
        ..defaults
    };
    let beliefs = Beliefs::new(&world.algorithms.factor_graph, options);
    world.algorithms.keep([
        ("beliefs", matrix_text(&beliefs.probabilities)),
        ("settled", beliefs.is_settled.to_string()),
    ]);
}

#[given(expr = "variables with {string} states")]
fn variables_with_states(world: &mut CoreWorld, state_counts: String) {
    world.algorithms.factor_graph.state_counts = parse_counts(&state_counts);
}

#[given("the factors")]
fn factors(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let rows = table.rows.iter().skip(1);
    let factors = rows.map(|row| Factor {
        variables: parse_counts(&row[0]),
        weights: parse_numbers(&row[1]),
    });
    world.algorithms.factor_graph.factors = factors.collect();
}

#[when("I propagate beliefs")]
fn propagate_beliefs(world: &mut CoreWorld) {
    propagate(world);
}

#[then(expr = "the beliefs should be {string}")]
fn beliefs_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("beliefs"), expected);
}

#[then("the beliefs should be settled")]
fn beliefs_are_settled(world: &mut CoreWorld) {
    assert_eq!(world.algorithms.result("settled"), "true");
}

#[then("the beliefs should not be settled")]
fn beliefs_are_not_settled(world: &mut CoreWorld) {
    assert_eq!(world.algorithms.result("settled"), "false");
}

#[then(expr = "propagating beliefs should fail with {string}")]
fn propagating_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| propagate(world)), message);
}

#[then(expr = "the posterior of {string} after {string} should be {string}")]
fn posterior_is(_: &mut CoreWorld, priors: String, likelihoods: String, expected: String) {
    let chances = posterior(&parse_numbers(&priors), &parse_numbers(&likelihoods));
    let text = chances.map_or("none".into(), |chances| numbers_text(&chances));
    assert_eq!(text, expected);
}

#[then(expr = "the posterior of {string} after {string} should fail with {string}")]
fn posterior_fails(_: &mut CoreWorld, priors: String, likelihoods: String, message: String) {
    let (priors, likelihoods) = (parse_numbers(&priors), parse_numbers(&likelihoods));
    assert_eq!(panic_message(|| posterior(&priors, &likelihoods)), message);
}
