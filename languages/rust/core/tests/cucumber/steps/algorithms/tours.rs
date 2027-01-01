use cucumber::{given, then, when};
use hyway_core::data_structures::arrays::weighted_index;
use hyway_core::math::geometry::euclidean_distance;
use hyway_core::optimization::tours::{
    nearest_neighbour_tour, order_crossover, random_reversal, tour_length, AntColony,
    AntColonyOptions,
};

use super::parsing::{parse_rows, rounded_text, rows_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_list, parse_numbers};
use crate::world::{join, CoreWorld};

fn distances(world: &CoreWorld) -> Vec<Vec<f64>> {
    let places = &world.algorithms.rows;
    let row = |place: &Vec<f64>| {
        let others = places.iter();
        others
            .map(|other| euclidean_distance(place, other))
            .collect()
    };
    places.iter().map(row).collect()
}

fn send_out(world: &mut CoreWorld) -> AntColony {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = AntColonyOptions::default();
    let options = AntColonyOptions {
        ant_count: rows.given_count("ant count"),
        round_count: rows.count("round count", defaults.round_count),
        evaporation: rows.number("evaporation", defaults.evaporation),
        trail_weight: rows.number("trail weight", defaults.trail_weight),
        nearness_weight: rows.number("nearness weight", defaults.nearness_weight),
    };
    let distances = distances(world);
    AntColony::new(&distances, options, &mut world.machine_learning.rng)
}

fn crossover(world: &mut CoreWorld, parent: &str, other_parent: &str) -> Vec<String> {
    let parents = [parse_list(parent), parse_list(other_parent)];
    let rng = &mut world.machine_learning.rng;
    order_crossover([&parents[0], &parents[1]], rng)
}

#[given(expr = "the places {string}")]
fn places(world: &mut CoreWorld, points: String) {
    world.algorithms.rows = parse_rows(&points, " ");
}

#[then(expr = "the tour {string} should be {float} long")]
fn tour_is_long(world: &mut CoreWorld, tour: String, length: f64) {
    let tour: Vec<usize> = parse_list(&tour)
        .iter()
        .map(|place| place.parse().expect("a place is a whole number"))
        .collect();
    let actual = tour_length(&distances(world), &tour);
    assert_eq!(rounded_text(actual), rounded_text(length));
}

#[then(expr = "the nearest neighbour tour from {int} should be {string}")]
fn nearest_neighbours(world: &mut CoreWorld, start: usize, tour: String) {
    assert_eq!(join(nearest_neighbour_tour(&distances(world), start)), tour);
}

#[then(expr = "finding the nearest neighbour tour from {int} should fail with {string}")]
fn nearest_neighbours_fail(world: &mut CoreWorld, start: usize, message: String) {
    let actual = panic_message(|| nearest_neighbour_tour(&distances(world), start));
    assert_eq!(actual, message);
}

#[then(expr = "a random reversal of {string} should be {string}")]
fn reversal(world: &mut CoreWorld, items: String, expected: String) {
    let reversed = random_reversal(&parse_list(&items), &mut world.machine_learning.rng);
    assert_eq!(reversed.join(","), expected);
}

#[then(expr = "an order crossover of {string} and {string} should be {string}")]
fn crossover_is(world: &mut CoreWorld, parent: String, other_parent: String, expected: String) {
    let child = crossover(world, &parent, &other_parent);
    assert_eq!(child.join(","), expected);
}

#[then(expr = "an order crossover of {string} and {string} should fail with {string}")]
fn crossover_fails(world: &mut CoreWorld, parent: String, other_parent: String, message: String) {
    let actual = panic_message(|| crossover(world, &parent, &other_parent));
    assert_eq!(actual, message);
}

#[when("I send out an ant colony")]
fn ant_colony(world: &mut CoreWorld) {
    let AntColony { best, trails } = send_out(world);
    world.algorithms.keep([
        ("tour", join(best.state)),
        ("length", rounded_text(best.cost)),
        ("trails", rows_text(&trails)),
    ]);
}

#[then(expr = "the colony's best tour should be {string} with a length of {float}")]
fn best_tour(world: &mut CoreWorld, tour: String, length: f64) {
    assert_eq!(world.algorithms.result("tour"), tour);
    assert_eq!(world.algorithms.result("length"), rounded_text(length));
}

#[then(expr = "the colony's best tour should be {float} long")]
fn best_tour_length(world: &mut CoreWorld, length: f64) {
    assert_eq!(world.algorithms.result("length"), rounded_text(length));
}

#[then(expr = "the colony's trail from {int} to {int} should be {float}")]
fn trail(world: &mut CoreWorld, from: usize, to: usize, expected: f64) {
    let trails = parse_rows(world.algorithms.result("trails"), " ");
    assert_eq!(rounded_text(trails[from][to]), rounded_text(expected));
}

#[then(expr = "sending out an ant colony should fail with {string}")]
fn ant_colony_fails(world: &mut CoreWorld, message: String) {
    assert_eq!(panic_message(|| send_out(world)), message);
}

#[then(expr = "a weighted index of {string} should be {string}")]
fn weighted_index_is(world: &mut CoreWorld, weights: String, expected: String) {
    let index = weighted_index(&parse_numbers(&weights), &mut world.machine_learning.rng);
    let actual = index.map_or("none".into(), |index| index.to_string());
    assert_eq!(actual, expected);
}

#[then(expr = "a weighted index of {string} should fail with {string}")]
fn weighted_index_fails(world: &mut CoreWorld, weights: String, message: String) {
    let weights = parse_numbers(&weights);
    let actual = panic_message(|| weighted_index(&weights, &mut world.machine_learning.rng));
    assert_eq!(actual, message);
}
