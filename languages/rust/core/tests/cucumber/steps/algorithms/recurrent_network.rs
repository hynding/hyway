use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::machine_learning::TrainingSet;
use hyway_core::neural_networks::recurrent_networks::{RecurrentNetwork, RecurrentNetworkOptions};
use hyway_core::neural_networks::{trained_network, NetworkTraining, TrainableNetwork};

use super::parsing::{
    numbers_text, parse_activation, parse_descent_options, parse_rows, row_value,
};
use super::steepness::is_steep_as;
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

/// How near to its target an output has to come.
const NEARNESS: f64 = 0.1;

fn network(world: &CoreWorld) -> &RecurrentNetwork {
    let network = world.algorithms.recurrent_network.as_ref();
    network.expect("no recurrent network: add a step that gives one")
}

/// What the last neurons tell of a sample.
fn outputs(network: &RecurrentNetwork, sample: &[f64]) -> Vec<f64> {
    let mut values = network.settled_state(sample).values;
    values.split_off(values.len() - network.layout.output_count)
}

fn squared_error(network: &RecurrentNetwork, sample: &[f64], target: &[f64]) -> f64 {
    let outputs = outputs(network, sample);
    let pairs = outputs.iter().zip(target);
    pairs.fold(0.0, |cost, (output, target)| {
        cost + (output - target).powi(2) / 2.0
    })
}

#[given("the recurrent network")]
fn recurrent_network(world: &mut CoreWorld, step: &Step) {
    let table = step.table.as_ref().expect("the step needs a table");
    let has_hidden = table.rows.iter().any(|row| row[0] == "hidden count");
    let count = |name: &str| {
        let count = row_value(step, name).parse();
        count.expect("the scenario gives a whole number")
    };
    world.algorithms.recurrent_network = Some(RecurrentNetwork {
        layout: RecurrentNetworkOptions {
            hidden_count: if has_hidden { count("hidden count") } else { 0 },
            activation: parse_activation(row_value(step, "activation")),
            ..RecurrentNetworkOptions::new(count("input count"), count("output count"))
        },
        weights: parse_numbers(row_value(step, "weights")),
    });
}

#[when(
    expr = "I make a recurrent network with {int} inputs, {int} hidden neurons and {int} output(s)"
)]
fn make_recurrent_network(
    world: &mut CoreWorld,
    input_count: usize,
    hidden_count: usize,
    output_count: usize,
) {
    let layout = RecurrentNetworkOptions {
        hidden_count,
        ..RecurrentNetworkOptions::new(input_count, output_count)
    };
    let network = RecurrentNetwork::new(layout, &mut world.machine_learning.rng);
    world.algorithms.recurrent_network = Some(network);
}

#[then(expr = "the network should settle at {string} for {string}")]
fn network_settles_at(world: &mut CoreWorld, expected: String, sample: String) {
    let state = network(world).settled_state(&parse_numbers(&sample));
    assert_eq!(numbers_text(&state.values), expected);
    assert!(state.is_settled);
}

#[then(expr = "the network should not settle for {string}")]
fn network_does_not_settle(world: &mut CoreWorld, sample: String) {
    let state = network(world).settled_state(&parse_numbers(&sample));
    assert!(!state.is_settled);
}

#[then(expr = "settling for {string} should fail with {string}")]
fn settling_fails(world: &mut CoreWorld, sample: String, message: String) {
    let sample = parse_numbers(&sample);
    assert_eq!(
        panic_message(|| network(world).settled_state(&sample)),
        message
    );
}

#[then(expr = "the recurrent weights should be {string}")]
fn recurrent_weights_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(numbers_text(&network(world).weights), expected);
}

#[then(expr = "the recurrent gradient for {string} and {string} should be as steep as the cost")]
fn recurrent_gradient_is_steep(world: &mut CoreWorld, sample: String, target: String) {
    let network = network(world);
    let (sample, target) = (parse_numbers(&sample), parse_numbers(&target));
    let gradient = network.backpropagation(&sample, &target);
    let cost_by =
        |weights: &[f64]| squared_error(&network.with_weights(weights.to_vec()), &sample, &target);
    assert!(is_steep_as(&gradient, cost_by, &network.weights));
}

#[when(expr = "I train the recurrent network on {string} with the targets {string}")]
fn train_recurrent_network(world: &mut CoreWorld, samples: String, targets: String) {
    let training = NetworkTraining {
        network: &network(world).clone(),
        training_set: TrainingSet {
            samples: &parse_rows(&samples, ";"),
            labels: &parse_rows(&targets, ";"),
        },
    };
    let options = parse_descent_options(&world.data_formats.options);
    let trained = trained_network(&training, options, &mut world.machine_learning.rng);
    world.algorithms.recurrent_network = Some(trained);
}

#[then(expr = "the recurrent network should tell about {string} of {string}")]
fn recurrent_network_tells(world: &mut CoreWorld, targets: String, samples: String) {
    let pairs = parse_rows(&samples, ";").into_iter();
    for (sample, target) in pairs.zip(parse_rows(&targets, ";")) {
        let output = outputs(network(world), &sample)[0];
        assert!(
            (output - target[0]).abs() < NEARNESS,
            "{output} is not about {}",
            target[0]
        );
    }
}
