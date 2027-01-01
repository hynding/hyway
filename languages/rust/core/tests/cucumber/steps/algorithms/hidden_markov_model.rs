use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::inference::hidden_markov_models::{
    baum_welch, likeliest_states, BaumWelchOptions, HiddenMarkovModel, StateProbabilities,
};

use super::parsing::{
    matrix_text, parse_counts, parse_rows, rounded_text, row_value, NumberOptions,
};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::{join, CoreWorld};

fn learn_model(world: &mut CoreWorld, sequences: &str) {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = BaumWelchOptions::default();
    let options = BaumWelchOptions {
        max_rounds: rows.count("max rounds", defaults.max_rounds),
        ..defaults
    };
    let sequences: Vec<Vec<usize>> = sequences.split(';').map(parse_counts).collect();
    let start = world.algorithms.hidden_markov_model.clone();
    let learnt = baum_welch(start, &sequences, options);
    world.algorithms.hidden_markov_model = learnt.model;
    world
        .algorithms
        .keep([("settled", learnt.is_settled.to_string())]);
}

#[given("the hidden Markov model")]
fn hidden_markov_model(world: &mut CoreWorld, step: &Step) {
    world.algorithms.hidden_markov_model = HiddenMarkovModel {
        start: parse_numbers(row_value(step, "start")),
        transitions: parse_rows(row_value(step, "transitions"), ";"),
        emissions: parse_rows(row_value(step, "emissions"), ";"),
    };
}

#[then(expr = "the likeliest states behind {string} should be {string}")]
fn likeliest_states_are(world: &mut CoreWorld, observations: String, expected: String) {
    let model = &world.algorithms.hidden_markov_model;
    let states = likeliest_states(model, &parse_counts(&observations));
    assert_eq!(states.map_or("none".into(), join), expected);
}

#[when(expr = "I find the state probabilities behind {string}")]
fn find_state_probabilities(world: &mut CoreWorld, observations: String) {
    let model = &world.algorithms.hidden_markov_model;
    let found = StateProbabilities::new(model, &parse_counts(&observations));
    let (chances, log_likelihood) = found.map_or(("none".into(), f64::NEG_INFINITY), |found| {
        (matrix_text(&found.probabilities), found.log_likelihood)
    });
    world.algorithms.keep([
        ("chances", chances),
        ("log likelihood", rounded_text(log_likelihood)),
    ]);
}

#[then(expr = "the chances should be {string}")]
fn chances_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("chances"), expected);
}

#[then(expr = "the log likelihood should be {float}")]
fn log_likelihood_is(world: &mut CoreWorld, expected: f64) {
    let log_likelihood = world.algorithms.result("log likelihood");
    assert_eq!(log_likelihood, rounded_text(expected));
}

#[when(expr = "I learn a hidden Markov model from {string}")]
fn learn_hidden_markov_model(world: &mut CoreWorld, sequences: String) {
    learn_model(world, &sequences);
}

#[then(expr = "the learnt transitions should be {string}")]
fn learnt_transitions_are(world: &mut CoreWorld, expected: String) {
    let model = &world.algorithms.hidden_markov_model;
    assert_eq!(matrix_text(&model.transitions), expected);
}

#[then("the learnt model should be settled")]
fn learnt_model_is_settled(world: &mut CoreWorld) {
    assert_eq!(world.algorithms.result("settled"), "true");
}

#[then("the learnt model should not be settled")]
fn learnt_model_is_not_settled(world: &mut CoreWorld) {
    assert_eq!(world.algorithms.result("settled"), "false");
}

#[then(expr = "learning a hidden Markov model from {string} should fail with {string}")]
fn learning_fails(world: &mut CoreWorld, sequences: String, message: String) {
    assert_eq!(panic_message(|| learn_model(world, &sequences)), message);
}
