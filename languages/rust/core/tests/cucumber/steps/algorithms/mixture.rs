use cucumber::{then, when};
use hyway_core::inference::mixtures::{
    mixture_probabilities, GaussianMixture, GaussianMixtureOptions, GaussianPart,
};

use super::parsing::{matrix_text, numbers_text, parse_rows, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn find_mixture(world: &mut CoreWorld, samples: &str) -> Vec<GaussianPart> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = GaussianMixtureOptions::new(rows.count("part count", 1));
    let options = GaussianMixtureOptions {
        max_rounds: rows.count("max rounds", defaults.max_rounds),
        ..defaults
    };
    let rng = &mut world.machine_learning.rng;
    GaussianMixture::new(&parse_rows(samples, ";"), options, rng).parts
}

#[when(expr = "I find a Gaussian mixture of {string}")]
fn find_gaussian_mixture(world: &mut CoreWorld, samples: String) {
    world.algorithms.parts = find_mixture(world, &samples);
}

#[then(expr = "the shares should be {string}")]
fn shares_are(world: &mut CoreWorld, expected: String) {
    let parts = world.algorithms.parts.iter();
    let shares: Vec<f64> = parts.map(|part| part.share).collect();
    assert_eq!(numbers_text(&shares), expected);
}

#[then(expr = "the means of the parts should be {string}")]
fn means_are(world: &mut CoreWorld, expected: String) {
    let parts = world.algorithms.parts.iter();
    let means: Vec<Vec<f64>> = parts.map(|part| part.mean.clone()).collect();
    assert_eq!(matrix_text(&means), expected);
}

#[then(expr = "the covariances of the parts should be {string}")]
fn covariances_are(world: &mut CoreWorld, expected: String) {
    let parts = world.algorithms.parts.iter();
    let covariances: Vec<Vec<f64>> = parts.map(|part| part.covariance.concat()).collect();
    assert_eq!(matrix_text(&covariances), expected);
}

#[then(expr = "the sample {string} should belong to the parts by {string}")]
fn sample_belongs_by(world: &mut CoreWorld, sample: String, expected: String) {
    let shares = mixture_probabilities(&world.algorithms.parts, &parse_numbers(&sample));
    assert_eq!(numbers_text(&shares), expected);
}

#[then(expr = "finding a Gaussian mixture of {string} should fail with {string}")]
fn finding_mixture_fails(world: &mut CoreWorld, samples: String, message: String) {
    assert_eq!(panic_message(|| find_mixture(world, &samples)), message);
}

#[then(expr = "telling where the sample {string} belongs should fail with {string}")]
fn telling_fails(world: &mut CoreWorld, sample: String, message: String) {
    let parts = &world.algorithms.parts;
    let sample = parse_numbers(&sample);
    assert_eq!(
        panic_message(|| mixture_probabilities(parts, &sample)),
        message
    );
}
