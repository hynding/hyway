use cucumber::then;
use hyway_core::data_structures::arrays::highest_index;
use hyway_core::math::geometry::nearest_index;
use hyway_core::math::linear_algebra::{
    cholesky_factor, dot_product, linear_solution, matrix_product, matrix_sum,
    symmetric_eigenpairs, transposed_matrix,
};
use hyway_core::math::random::random_normal;
use hyway_core::math::statistics::{centred_values, log_sum, shares, softmax, variance};

use super::parsing::{matrix_text, numbers_text, parse_rows, rounded_text};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn parse_matrix(text: &str) -> Vec<Vec<f64>> {
    parse_rows(text, ";")
}

fn solve(matrix: &str, constants: &str) -> String {
    let solution = linear_solution(&parse_matrix(matrix), &parse_numbers(constants));
    solution.map_or("none".into(), |numbers| numbers_text(&numbers))
}

#[then(expr = "the dot product of {string} and {string} should be {float}")]
fn dot_product_is(_: &mut CoreWorld, vector: String, other_vector: String, expected: f64) {
    let product = dot_product(&parse_numbers(&vector), &parse_numbers(&other_vector));
    assert_eq!(rounded_text(product), rounded_text(expected));
}

#[then(expr = "the dot product of {string} and {string} should fail with {string}")]
fn dot_product_fails(_: &mut CoreWorld, vector: String, other_vector: String, message: String) {
    let (vector, other_vector) = (parse_numbers(&vector), parse_numbers(&other_vector));
    assert_eq!(
        panic_message(|| dot_product(&vector, &other_vector)),
        message
    );
}

#[then(expr = "the matrix product of {string} and {string} should be {string}")]
fn matrix_product_is(_: &mut CoreWorld, matrix: String, other_matrix: String, expected: String) {
    let product = matrix_product(&parse_matrix(&matrix), &parse_matrix(&other_matrix));
    assert_eq!(matrix_text(&product), expected);
}

#[then(expr = "the matrix product of {string} and {string} should fail with {string}")]
fn matrix_product_fails(_: &mut CoreWorld, matrix: String, other_matrix: String, message: String) {
    let (matrix, other_matrix) = (parse_matrix(&matrix), parse_matrix(&other_matrix));
    assert_eq!(
        panic_message(|| matrix_product(&matrix, &other_matrix)),
        message
    );
}

#[then(expr = "the transposed matrix of {string} should be {string}")]
fn transposed_matrix_is(_: &mut CoreWorld, matrix: String, expected: String) {
    let transposed = transposed_matrix(&parse_matrix(&matrix));
    assert_eq!(matrix_text(&transposed), expected);
}

#[then(expr = "the linear solution of {string} for {string} should be {string}")]
fn linear_solution_is(_: &mut CoreWorld, matrix: String, constants: String, expected: String) {
    assert_eq!(solve(&matrix, &constants), expected);
}

#[then(expr = "finding the linear solution of {string} for {string} should fail with {string}")]
fn linear_solution_fails(_: &mut CoreWorld, matrix: String, constants: String, message: String) {
    assert_eq!(panic_message(|| solve(&matrix, &constants)), message);
}

#[then(expr = "the softmax of {string} should be {string}")]
fn softmax_is(_: &mut CoreWorld, values: String, expected: String) {
    assert_eq!(numbers_text(&softmax(&parse_numbers(&values))), expected);
}

#[then(expr = "the variance of {string} should be {float}")]
fn variance_is(_: &mut CoreWorld, values: String, expected: f64) {
    let actual = variance(&parse_numbers(&values));
    assert_eq!(rounded_text(actual), rounded_text(expected));
}

#[then(expr = "the highest index of {string} should be {string}")]
fn highest_index_is(_: &mut CoreWorld, values: String, expected: String) {
    let index = highest_index(&parse_numbers(&values));
    assert_eq!(index.map_or("none".into(), |i| i.to_string()), expected);
}

fn eigenpairs_text(matrix: &str) -> String {
    let pairs = symmetric_eigenpairs(&parse_matrix(matrix));
    let texts: Vec<String> = pairs
        .iter()
        .map(|pair| {
            let value = rounded_text(pair.value);
            format!("{value}: {}", numbers_text(&pair.vector))
        })
        .collect();
    texts.join("; ")
}

#[then(expr = "the symmetric eigenpairs of {string} should be {string}")]
fn eigenpairs_are(_: &mut CoreWorld, matrix: String, expected: String) {
    assert_eq!(eigenpairs_text(&matrix), expected);
}

#[then(expr = "finding the symmetric eigenpairs of {string} should fail with {string}")]
fn eigenpairs_fail(_: &mut CoreWorld, matrix: String, message: String) {
    assert_eq!(panic_message(|| eigenpairs_text(&matrix)), message);
}

#[then(expr = "the centred values of {string} should be {string}")]
fn centred_values_are(_: &mut CoreWorld, values: String, expected: String) {
    let centred = centred_values(&parse_numbers(&values));
    assert_eq!(numbers_text(&centred), expected);
}

#[then(expr = "the nearest index to {string} of {string} should be {string}")]
fn nearest_index_is(_: &mut CoreWorld, point: String, points: String, expected: String) {
    let index = nearest_index(&parse_matrix(&points), &parse_numbers(&point));
    assert_eq!(index.map_or("none".into(), |i| i.to_string()), expected);
}

#[then(expr = "the matrix sum of {string} and {string} should be {string}")]
fn matrix_sum_is(_: &mut CoreWorld, matrix: String, other_matrix: String, expected: String) {
    let sum = matrix_sum(&parse_matrix(&matrix), &parse_matrix(&other_matrix));
    assert_eq!(matrix_text(&sum), expected);
}

#[then(expr = "the matrix sum of {string} and {string} should fail with {string}")]
fn matrix_sum_fails(_: &mut CoreWorld, matrix: String, other_matrix: String, message: String) {
    let (matrix, other_matrix) = (parse_matrix(&matrix), parse_matrix(&other_matrix));
    assert_eq!(
        panic_message(|| matrix_sum(&matrix, &other_matrix)),
        message
    );
}

#[then(expr = "the Cholesky factor of {string} should be {string}")]
fn cholesky_factor_is(_: &mut CoreWorld, matrix: String, expected: String) {
    let factor = cholesky_factor(&parse_matrix(&matrix));
    assert_eq!(
        factor.map_or("none".into(), |rows| matrix_text(&rows)),
        expected
    );
}

#[then(expr = "the shares of {string} should be {string}")]
fn shares_are(_: &mut CoreWorld, amounts: String, expected: String) {
    let found = shares(&parse_numbers(&amounts));
    assert_eq!(
        found.map_or("none".into(), |parts| numbers_text(&parts)),
        expected
    );
}

#[then(expr = "the log sum of {string} should be {string}")]
fn log_sum_is(_: &mut CoreWorld, logarithms: String, expected: String) {
    assert_eq!(rounded_text(log_sum(&parse_numbers(&logarithms))), expected);
}

#[then(
    expr = "the random normal number around {float} with a deviation of {float} should be {float}"
)]
fn random_normal_is(world: &mut CoreWorld, mean: f64, deviation: f64, expected: f64) {
    let number = random_normal(mean, deviation, &mut world.machine_learning.rng);
    assert_eq!(rounded_text(number), rounded_text(expected));
}
