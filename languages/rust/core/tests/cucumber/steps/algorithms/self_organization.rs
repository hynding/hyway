use cucumber::{then, when};
use hyway_core::machine_learning::nearest_neighbours::nearest_neighbour_prediction;
use hyway_core::machine_learning::TrainingSet;
use hyway_core::math::geometry::{euclidean_distance, point_between};
use hyway_core::neural_networks::growing_maps::{growing_map, GrowingMapOptions, MapNode};
use hyway_core::neural_networks::vector_quantization::{
    VectorQuantizationOptions, VectorQuantizer,
};

use super::parsing::{numbers_text, parse_rows, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn learn(world: &mut CoreWorld) -> VectorQuantizer<String> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = VectorQuantizationOptions::default();
    let options = VectorQuantizationOptions {
        prototypes_per_label: rows.count("prototypes per label", defaults.prototypes_per_label),
        learning_rate: rows.number("learning rate", defaults.learning_rate),
        epoch_count: rows.count("epoch count", defaults.epoch_count),
    };
    let state = &mut world.machine_learning;
    let training_set = TrainingSet {
        samples: &state.samples,
        labels: &state.labels,
    };
    VectorQuantizer::new(training_set, options, &mut state.rng)
}

fn prototypes(world: &CoreWorld) -> &VectorQuantizer<String> {
    let prototypes = world.algorithms.prototypes.as_ref();
    prototypes.expect("no prototypes: add a step that learns them")
}

fn grow(world: &mut CoreWorld, samples: &str) -> Vec<MapNode> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = GrowingMapOptions::default();
    let growing_epoch_count = rows.count("growing epoch count", defaults.growing_epoch_count);
    let smoothing_epoch_count = rows.count("smoothing epoch count", defaults.smoothing_epoch_count);
    let options = GrowingMapOptions {
        spread_factor: rows.number("spread factor", defaults.spread_factor),
        learning_rate: rows.number("learning rate", defaults.learning_rate),
        growing_epoch_count,
        smoothing_epoch_count,
    };
    let samples = parse_rows(samples, ";");
    growing_map(&samples, options, &mut world.machine_learning.rng)
}

#[when("I learn prototypes")]
fn learn_prototypes(world: &mut CoreWorld) {
    world.algorithms.prototypes = Some(learn(world));
}

#[then(expr = "the prototypes should be {string}")]
fn prototypes_are(world: &mut CoreWorld, expected: String) {
    let VectorQuantizer { samples, labels } = prototypes(world);
    let pairs = samples.iter().zip(labels);
    let texts: Vec<String> = pairs
        .map(|(sample, label)| format!("{label} {}", numbers_text(sample)))
        .collect();
    assert_eq!(texts.join(";"), expected);
}

#[then(expr = "the prototypes should give {string} for {string}")]
fn prototypes_give(world: &mut CoreWorld, expected: String, samples: String) {
    let training_set = prototypes(world).training_set();
    let samples = parse_rows(&samples, ";");
    let predictions: Vec<&str> = samples
        .iter()
        .map(|sample| nearest_neighbour_prediction(training_set, sample, 1).as_str())
        .collect();
    assert_eq!(predictions.join(";"), expected);
}

#[then(expr = "learning prototypes should fail with {string}")]
fn learning_prototypes_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| learn(world)), message);
}

#[when(expr = "I grow a map over {string}")]
fn grow_map(world: &mut CoreWorld, samples: String) {
    world.algorithms.map_nodes = grow(world, &samples);
}

#[then(expr = "the map should be {string}")]
fn map_is(world: &mut CoreWorld, expected: String) {
    let nodes = world.algorithms.map_nodes.iter();
    let texts: Vec<String> = nodes
        .map(|node| {
            let weights = numbers_text(&node.weights);
            format!("{},{} {weights}", node.place.x, node.place.y)
        })
        .collect();
    assert_eq!(texts.join(";"), expected);
}

#[then(expr = "the map should have {int} nodes")]
fn map_has_nodes(world: &mut CoreWorld, count: usize) {
    assert_eq!(world.algorithms.map_nodes.len(), count);
}

#[then(expr = "the map should have more than {int} nodes")]
fn map_has_more_nodes(world: &mut CoreWorld, count: usize) {
    assert!(world.algorithms.map_nodes.len() > count);
}

#[then(expr = "every sample of {string} should be less than {float} from a node")]
fn samples_are_near(world: &mut CoreWorld, samples: String, limit: f64) {
    let nodes = &world.algorithms.map_nodes;
    for sample in parse_rows(&samples, ";") {
        let mut distances = nodes
            .iter()
            .map(|node| euclidean_distance(&node.weights, &sample));
        assert!(
            distances.any(|distance| distance < limit),
            "no node is near {sample:?}"
        );
    }
}

#[then(expr = "growing a map over {string} should fail with {string}")]
fn growing_map_fails(world: &mut CoreWorld, samples: String, message: String) {
    assert_eq!(panic_message(|| grow(world, &samples)), message);
}

#[then(expr = "the point {float} of the way from {string} to {string} should be {string}")]
fn point_between_is(_: &mut CoreWorld, share: f64, point: String, other: String, expected: String) {
    let between = point_between(&parse_numbers(&point), &parse_numbers(&other), share);
    assert_eq!(numbers_text(&between), expected);
}

#[then(expr = "the point {float} of the way from {string} to {string} should fail with {string}")]
fn point_between_fails(
    _: &mut CoreWorld,
    share: f64,
    point: String,
    other: String,
    message: String,
) {
    let (point, other) = (parse_numbers(&point), parse_numbers(&other));
    assert_eq!(
        panic_message(|| point_between(&point, &other, share)),
        message
    );
}
