use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::machine_learning::TrainingSet;
use hyway_core::neural_networks::dense_networks::{
    DenseNetwork, DenseNetworkOptions, OutputActivation,
};
use hyway_core::neural_networks::{trained_network, NetworkTraining, TrainableNetwork};

use super::parsing::{
    matrix_text, numbers_text, parse_activation, parse_counts, parse_descent_options, parse_rows,
    rounded_text, row_value,
};
use super::steepness::is_steep_as;
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn parse_output_activation(word: &str) -> OutputActivation {
    match word {
        "identity" => OutputActivation::Identity,
        "sigmoid" => OutputActivation::Sigmoid,
        "softmax" => OutputActivation::Softmax,
        other => panic!("unknown output activation {other:?}"),
    }
}

fn network(world: &CoreWorld) -> &DenseNetwork {
    let network = world.algorithms.dense_network.as_ref();
    network.expect("no dense network: add a step that gives one")
}

fn cost(network: &DenseNetwork, samples: &str, targets: &str) -> f64 {
    network.cost(TrainingSet {
        samples: &parse_rows(samples, ";"),
        labels: &parse_rows(targets, ";"),
    })
}

fn make_network(world: &mut CoreWorld, layer_sizes: &str) -> DenseNetwork {
    let layout = DenseNetworkOptions::new(parse_counts(layer_sizes));
    DenseNetwork::new(layout, &mut world.machine_learning.rng)
}

#[given("the dense network")]
fn dense_network(world: &mut CoreWorld, step: &Step) {
    world.algorithms.dense_network = Some(DenseNetwork {
        layout: DenseNetworkOptions {
            layer_sizes: parse_counts(row_value(step, "layer sizes")),
            hidden_activation: parse_activation(row_value(step, "hidden activation")),
            output_activation: parse_output_activation(row_value(step, "output activation")),
        },
        weights: parse_numbers(row_value(step, "weights")),
    });
}

#[then(expr = "the layers should tell {string} of {string}")]
fn layers_tell(world: &mut CoreWorld, expected: String, sample: String) {
    let outputs = network(world).layer_outputs(&parse_numbers(&sample));
    assert_eq!(matrix_text(&outputs), expected);
}

#[then(expr = "the network output for {string} should be {string}")]
fn network_output_is(world: &mut CoreWorld, sample: String, expected: String) {
    let output = network(world).output(&parse_numbers(&sample));
    assert_eq!(numbers_text(&output), expected);
}

#[then(expr = "the network output for {string} should fail with {string}")]
fn network_output_fails(world: &mut CoreWorld, sample: String, message: String) {
    let sample = parse_numbers(&sample);
    assert_eq!(panic_message(|| network(world).output(&sample)), message);
}

#[then(expr = "the network gradient for {string} and {string} should be {string}")]
fn gradient_is(world: &mut CoreWorld, sample: String, target: String, expected: String) {
    let (sample, target) = (parse_numbers(&sample), parse_numbers(&target));
    let gradient = network(world).backpropagation(&sample, &target);
    assert_eq!(numbers_text(&gradient), expected);
}

#[then(expr = "the network gradient for {string} and {string} should fail with {string}")]
fn gradient_fails(world: &mut CoreWorld, sample: String, target: String, message: String) {
    let (sample, target) = (parse_numbers(&sample), parse_numbers(&target));
    assert_eq!(
        panic_message(|| network(world).backpropagation(&sample, &target)),
        message
    );
}

#[then(expr = "the network gradient for {string} and {string} should be as steep as the cost")]
fn gradient_is_steep_as_cost(world: &mut CoreWorld, sample: String, target: String) {
    let network = network(world);
    let gradient = network.backpropagation(&parse_numbers(&sample), &parse_numbers(&target));
    let cost_by = |weights: &[f64]| cost(&network.with_weights(weights.to_vec()), &sample, &target);
    assert!(is_steep_as(&gradient, cost_by, &network.weights));
}

#[then(expr = "the network cost of {string} with the targets {string} should be {float}")]
fn network_cost_is(world: &mut CoreWorld, samples: String, targets: String, expected: f64) {
    let actual = cost(network(world), &samples, &targets);
    assert_eq!(rounded_text(actual), rounded_text(expected));
}

#[then(expr = "the network cost of {string} with the targets {string} should be below {float}")]
fn network_cost_is_below(world: &mut CoreWorld, samples: String, targets: String, limit: f64) {
    let actual = cost(network(world), &samples, &targets);
    assert!(actual < limit, "{actual} is not below {limit}");
}

#[when(expr = "I make a dense network with the layer sizes {string}")]
fn make_dense_network(world: &mut CoreWorld, layer_sizes: String) {
    world.algorithms.dense_network = Some(make_network(world, &layer_sizes));
}

#[then(expr = "making a dense network with the layer sizes {string} should fail with {string}")]
fn making_dense_network_fails(world: &mut CoreWorld, layer_sizes: String, message: String) {
    assert_eq!(panic_message(|| make_network(world, &layer_sizes)), message);
}

#[then(expr = "the network weights should be {string}")]
fn network_weights_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(numbers_text(&network(world).weights), expected);
}

#[when(expr = "I train the network on {string} with the targets {string}")]
fn train_network(world: &mut CoreWorld, samples: String, targets: String) {
    let training_set = TrainingSet {
        samples: &parse_rows(&samples, ";"),
        labels: &parse_rows(&targets, ";"),
    };
    let training = NetworkTraining {
        network: &network(world).clone(),
        training_set,
    };
    let options = parse_descent_options(&world.data_formats.options);
    let trained = trained_network(&training, options, &mut world.machine_learning.rng);
    world.algorithms.dense_network = Some(trained);
}
