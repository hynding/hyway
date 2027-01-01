use cucumber::{then, when};
use hyway_core::machine_learning::components::{
    NonnegativeFactors, NonnegativeFactorsOptions, PrincipalComponents,
};

use super::parsing::{matrix_text, numbers_text, parse_rows, rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

/// How close to nothing a seeded factorization has to come.
const NEARNESS: f64 = 0.01;

fn find_components(samples: &str, component_count: usize) -> PrincipalComponents {
    PrincipalComponents::new(&parse_rows(samples, ";"), component_count)
}

fn find_factors(world: &mut CoreWorld, matrix: &str) -> NonnegativeFactors {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = NonnegativeFactorsOptions::new(rows.count("part count", 1));
    let options = NonnegativeFactorsOptions {
        round_count: rows.count("round count", defaults.round_count),
        ..defaults
    };
    let matrix = parse_rows(matrix, ";");
    NonnegativeFactors::new(&matrix, options, &mut world.machine_learning.rng)
}

fn found_components(world: &CoreWorld) -> &PrincipalComponents {
    let components = world.algorithms.components.as_ref();
    components.expect("a step finds the components first")
}

#[when(expr = "I find {int} principal components of {string}")]
fn find_principal_components(world: &mut CoreWorld, component_count: usize, samples: String) {
    let found = find_components(&samples, component_count);
    world.algorithms.keep([
        ("means", numbers_text(&found.means)),
        ("components", matrix_text(&found.components)),
        ("variances", numbers_text(&found.variances)),
    ]);
    world.algorithms.components = Some(found);
}

#[then(regex = r#"^the (means|components|variances|weights|parts) should be "([^"]*)"$"#)]
fn found_numbers(world: &mut CoreWorld, name: String, expected: String) {
    assert_eq!(world.algorithms.result(&name), expected);
}

#[then(expr = "the sample {string} should be projected to {string}")]
fn projected_to(world: &mut CoreWorld, sample: String, expected: String) {
    let projected = found_components(world).projected_sample(&parse_numbers(&sample));
    assert_eq!(numbers_text(&projected), expected);
}

#[then(expr = "projecting the sample {string} should fail with {string}")]
fn projecting_fails(world: &mut CoreWorld, sample: String, message: String) {
    let components = found_components(world);
    let sample = parse_numbers(&sample);
    assert_eq!(
        panic_message(|| components.projected_sample(&sample)),
        message
    );
}

#[then(expr = "finding {int} principal components of {string} should fail with {string}")]
fn principal_components_fail(_: &mut CoreWorld, count: usize, samples: String, message: String) {
    assert_eq!(panic_message(|| find_components(&samples, count)), message);
}

#[when(expr = "I find the non-negative factors of {string}")]
fn find_nonnegative_factors(world: &mut CoreWorld, matrix: String) {
    let found = find_factors(world, &matrix);
    world.algorithms.keep([
        ("weights", matrix_text(&found.weights)),
        ("parts", matrix_text(&found.parts)),
        ("cost", rounded_text(found.cost)),
    ]);
}

#[then(expr = "the factors should cost {float}")]
fn factors_cost(world: &mut CoreWorld, cost: f64) {
    assert_eq!(world.algorithms.result("cost"), rounded_text(cost));
}

#[then("the factors should cost about 0")]
fn factors_cost_about_nothing(world: &mut CoreWorld) {
    let cost = parse_numbers(world.algorithms.result("cost"));
    assert!(cost[0] < NEARNESS);
}

#[then(expr = "finding the non-negative factors of {string} should fail with {string}")]
fn nonnegative_factors_fail(world: &mut CoreWorld, matrix: String, message: String) {
    assert_eq!(panic_message(|| find_factors(world, &matrix)), message);
}
