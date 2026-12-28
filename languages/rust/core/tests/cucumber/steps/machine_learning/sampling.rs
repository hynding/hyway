use cucumber::{given, then, when};
use hyway_core::data_structures::arrays::{bootstrap_sample, most_frequent_index, random_subset};
use hyway_core::math::geometry::euclidean_distance;
use hyway_core::math::random::{random_number, SeededRng};
use hyway_core::math::statistics::{harmonic_number, mean};

use super::parsing::{panic_message, parse_list, parse_numbers};
use crate::steps::random_boolean::Fixed;
use crate::world::{CoreWorld, ScenarioRng};

const TOLERANCE: f64 = 1e-9;

#[given(expr = "the random numbers {string}")]
fn random_numbers(world: &mut CoreWorld, randoms: String) {
    world.machine_learning.rng = ScenarioRng::Scripted {
        values: parse_numbers(&randoms),
        next: 0,
    };
}

#[given(expr = "a seeded random with seed {int}")]
fn seeded_random(world: &mut CoreWorld, seed: u64) {
    world.machine_learning.rng = ScenarioRng::Seeded(SeededRng::new(seed));
}

#[when(expr = "I take a bootstrap sample of {int} from {string}")]
fn take_bootstrap_sample(world: &mut CoreWorld, count: usize, items: String) {
    let state = &mut world.machine_learning;
    state.picked = bootstrap_sample(&parse_list(&items), count, &mut state.rng);
}

#[when(expr = "I take a random subset of {int} from {string}")]
fn take_random_subset(world: &mut CoreWorld, count: usize, items: String) {
    let state = &mut world.machine_learning;
    state.picked = random_subset(&parse_list(&items), count, &mut state.rng);
}

#[then(expr = "the picked items should be {string}")]
fn picked_items(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.machine_learning.picked.join(","), expected);
}

#[then(expr = "taking a bootstrap sample of {int} from {string} should fail with {string}")]
fn bootstrap_sample_fails(_: &mut CoreWorld, count: usize, items: String, message: String) {
    let items = parse_list(&items);
    let actual = panic_message(|| bootstrap_sample(&items, count, &mut SeededRng::new(0)));
    assert_eq!(actual, message);
}

#[then(expr = "taking a random subset of {int} from {string} should fail with {string}")]
fn random_subset_fails(_: &mut CoreWorld, count: usize, items: String, message: String) {
    let items = parse_list(&items);
    let actual = panic_message(|| random_subset(&items, count, &mut SeededRng::new(0)));
    assert_eq!(actual, message);
}

#[then(expr = "the most frequent index of {string} should be {string}")]
fn most_frequent(_: &mut CoreWorld, items: String, expected: String) {
    let index = most_frequent_index(&parse_list(&items));
    assert_eq!(index.map_or("none".into(), |i| i.to_string()), expected);
}

#[then(expr = "the mean of {string} should be about {float}")]
fn mean_about(_: &mut CoreWorld, values: String, expected: f64) {
    assert!((mean(&parse_numbers(&values)) - expected).abs() < TOLERANCE);
}

#[then(expr = "the mean of {string} should fail with {string}")]
fn mean_fails(_: &mut CoreWorld, values: String, message: String) {
    let values = parse_numbers(&values);
    assert_eq!(panic_message(|| mean(&values)), message);
}

#[then(expr = "the Euclidean distance between {string} and {string} should be about {float}")]
fn distance_about(_: &mut CoreWorld, point: String, other_point: String, expected: f64) {
    let distance = euclidean_distance(&parse_numbers(&point), &parse_numbers(&other_point));
    assert!((distance - expected).abs() < TOLERANCE);
}

#[then(expr = "the Euclidean distance between {string} and {string} should fail with {string}")]
fn distance_fails(_: &mut CoreWorld, point: String, other_point: String, message: String) {
    let (point, other_point) = (parse_numbers(&point), parse_numbers(&other_point));
    assert_eq!(
        panic_message(|| euclidean_distance(&point, &other_point)),
        message
    );
}

#[then(
    expr = "the random number between {float} and {float} with a fixed random of {float} should be about {float}"
)]
fn random_number_about(_: &mut CoreWorld, low: f64, high: f64, fixed: f64, expected: f64) {
    assert!((random_number(low, high, &mut Fixed(fixed)) - expected).abs() < TOLERANCE);
}

#[then(expr = "the harmonic number of {int} should be about {float}")]
fn harmonic_about(_: &mut CoreWorld, n: usize, expected: f64) {
    assert!((harmonic_number(n) - expected).abs() < TOLERANCE);
}
