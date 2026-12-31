use cucumber::then;
use hyway_core::math::geometry::{
    bounced_vector, limited_vector, random_vector, scaled_vector, vector_difference, vector_length,
    vector_sum, Vector,
};

use super::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

const TOLERANCE: f64 = 1e-9;

/// Reads a vector written as "x,y".
fn parse_vector(text: &str) -> Vector {
    let numbers = parse_numbers(text);
    Vector {
        x: numbers[0],
        y: numbers[1],
    }
}

fn assert_about(actual: f64, expected: f64) {
    assert!(
        (actual - expected).abs() < TOLERANCE,
        "{actual} is not about {expected}"
    );
}

fn assert_vector_about(actual: Vector, expected: &str) {
    let expected = parse_vector(expected);
    assert_about(actual.x, expected.x);
    assert_about(actual.y, expected.y);
}

#[then(expr = "the sum of the vectors {string} and {string} should be about {string}")]
fn sum_about(_: &mut CoreWorld, vector: String, other_vector: String, expected: String) {
    let sum = vector_sum(parse_vector(&vector), parse_vector(&other_vector));
    assert_vector_about(sum, &expected);
}

#[then(expr = "the difference of the vectors {string} and {string} should be about {string}")]
fn difference_about(_: &mut CoreWorld, vector: String, other_vector: String, expected: String) {
    let difference = vector_difference(parse_vector(&vector), parse_vector(&other_vector));
    assert_vector_about(difference, &expected);
}

#[then(expr = "the vector {string} scaled by {float} should be about {string}")]
fn scaled_about(_: &mut CoreWorld, vector: String, scale: f64, expected: String) {
    assert_vector_about(scaled_vector(parse_vector(&vector), scale), &expected);
}

#[then(expr = "the length of the vector {string} should be about {float}")]
fn length_about(_: &mut CoreWorld, vector: String, expected: f64) {
    assert_about(vector_length(parse_vector(&vector)), expected);
}

#[then(expr = "the vector {string} limited to {float} should be about {string}")]
fn limited_about(_: &mut CoreWorld, vector: String, max_length: f64, expected: String) {
    assert_vector_about(limited_vector(parse_vector(&vector), max_length), &expected);
}

#[then(expr = "limiting the vector {string} to {float} should fail with {string}")]
fn limiting_fails(_: &mut CoreWorld, vector: String, max_length: f64, message: String) {
    let vector = parse_vector(&vector);
    assert_eq!(
        panic_message(|| limited_vector(vector, max_length)),
        message
    );
}

#[then(
    expr = "the velocity {string} bounced off a surface facing {string} should be about {string}"
)]
fn bounced_about(_: &mut CoreWorld, velocity: String, normal: String, expected: String) {
    let bounced = bounced_vector(parse_vector(&velocity), parse_vector(&normal));
    assert_vector_about(bounced, &expected);
}

#[then(expr = "a random vector at most {float} long should be about {string}")]
fn random_about(world: &mut CoreWorld, max_length: f64, expected: String) {
    let vector = random_vector(max_length, &mut world.machine_learning.rng);
    assert_vector_about(vector, &expected);
}
