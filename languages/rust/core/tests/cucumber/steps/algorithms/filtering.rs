use cucumber::gherkin::Step;
use cucumber::{given, then, when};
use hyway_core::inference::filtering::{filtered_estimates, KalmanEstimate, KalmanModel};

use super::parsing::{matrix_text, numbers_text, parse_rows, row_value};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::CoreWorld;

fn parse_measurement(text: &str) -> Option<Vec<f64>> {
    (text != "-").then(|| parse_numbers(text))
}

fn filter(world: &CoreWorld, measurements: &str, (mean, covariance): (&str, &str)) -> String {
    let model = world.algorithms.kalman_model.as_ref();
    let model = model.expect("no Kalman model: add a step that gives one");
    let start = KalmanEstimate {
        mean: parse_numbers(mean),
        covariance: parse_rows(covariance, ";"),
    };
    let measurements: Vec<Option<Vec<f64>>> =
        measurements.split(';').map(parse_measurement).collect();
    let estimates = filtered_estimates(model, &start, &measurements);
    let texts: Vec<String> = estimates
        .iter()
        .map(|estimate| {
            let covariance = matrix_text(&estimate.covariance);
            format!("{} +- {covariance}", numbers_text(&estimate.mean))
        })
        .collect();
    texts.join("; ")
}

#[given("the Kalman model")]
fn kalman_model(world: &mut CoreWorld, step: &Step) {
    let matrix = |name: &str| parse_rows(row_value(step, name), ";");
    world.algorithms.kalman_model = Some(KalmanModel {
        transition: matrix("transition"),
        transition_noise: matrix("transition noise"),
        measurement: matrix("measurement"),
        measurement_noise: matrix("measurement noise"),
    });
}

#[when(expr = "I filter {string} from {string} with a covariance of {string}")]
fn filter_measurements(
    world: &mut CoreWorld,
    measurements: String,
    mean: String,
    covariance: String,
) {
    let estimates = filter(world, &measurements, (&mean, &covariance));
    world.algorithms.keep([("estimates", estimates)]);
}

#[then(expr = "the estimates should be {string}")]
fn estimates_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("estimates"), expected);
}

#[then(
    expr = "filtering {string} from {string} with a covariance of {string} should fail with {string}"
)]
fn filtering_fails(
    world: &mut CoreWorld,
    measurements: String,
    mean: String,
    covariance: String,
    message: String,
) {
    let start = (mean.as_str(), covariance.as_str());
    assert_eq!(
        panic_message(|| filter(world, &measurements, start)),
        message
    );
}
