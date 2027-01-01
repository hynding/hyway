use cucumber::{given, then, when};
use hyway_core::math::random::Rng;
use hyway_core::optimization::annealing::{
    simulated_annealing, AnnealingOptions, AnnealingProblem,
};
use hyway_core::optimization::descent::{
    gradient_descent, stochastic_gradient_descent, DescentProblem, DescentResult,
    GradientDescentOptions, StochasticDescentOptions, StochasticDescentProblem,
};
use hyway_core::optimization::RatedState;

use super::parsing::{numbers_text, parse_rows, rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::{CoreWorld, ScenarioRng};

/// How close a seeded search has to come to the lowest point.
const NEARNESS: f64 = 0.01;

/// Whether every number of `text` is close to the one at its place in `expected`.
pub fn is_near(text: &str, expected: &str) -> bool {
    let expected = parse_numbers(expected);
    let mut pairs = parse_numbers(text).into_iter().zip(expected);
    pairs.all(|(value, other)| (value - other).abs() < NEARNESS)
}

/// The slope of the squared distance to `bottom`.
fn slope_from(point: &[f64], bottom: &[f64]) -> Vec<f64> {
    let pairs = point.iter().zip(bottom);
    pairs.map(|(value, low)| 2.0 * (value - low)).collect()
}

fn descend_bowl(world: &CoreWorld, start: &str) -> DescentResult {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = GradientDescentOptions::default();
    let options = GradientDescentOptions {
        learning_rate: rows.number("learning rate", defaults.learning_rate),
        momentum: rows.number("momentum", defaults.momentum),
        max_steps: rows.count("max steps", defaults.max_steps),
        tolerance: rows.number("tolerance", defaults.tolerance),
    };
    let bottom = &world.algorithms.rows[0];
    let problem = DescentProblem {
        start: &parse_numbers(start),
        gradient: |point: &[f64]| slope_from(point, bottom),
    };
    gradient_descent(&problem, options)
}

fn descend_to_samples(world: &mut CoreWorld, samples: &str, start: &str) -> Vec<f64> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = StochasticDescentOptions::default();
    let options = StochasticDescentOptions {
        learning_rate: rows.number("learning rate", defaults.learning_rate),
        momentum: rows.number("momentum", defaults.momentum),
        epoch_count: rows.count("epoch count", defaults.epoch_count),
        batch_size: rows.count("batch size", defaults.batch_size),
    };
    let samples = parse_rows(samples, ";");
    let problem = StochasticDescentProblem {
        start: &parse_numbers(start),
        sample_count: samples.len(),
        sample_gradient: |point: &[f64], sample: usize| slope_from(point, &samples[sample]),
    };
    stochastic_gradient_descent(&problem, options, &mut world.machine_learning.rng)
}

fn anneal(world: &mut CoreWorld, start: usize) -> RatedState<usize> {
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = AnnealingOptions::default();
    let options = AnnealingOptions {
        start_temperature: rows.number("start temperature", defaults.start_temperature),
        cooling_rate: rows.number("cooling rate", defaults.cooling_rate),
        step_count: rows.count("step count", defaults.step_count),
    };
    let costs = &world.algorithms.rows[0];
    let problem = AnnealingProblem {
        start,
        neighbour: |&place: &usize, rng: &mut ScenarioRng| {
            if rng.next_f64() < 0.5 {
                place.saturating_sub(1)
            } else {
                (place + 1).min(costs.len() - 1)
            }
        },
        cost: |&place: &usize| costs[place],
    };
    simulated_annealing(problem, options, &mut world.machine_learning.rng)
}

#[given(expr = "a bowl with its lowest point at {string}")]
fn bowl(world: &mut CoreWorld, bottom: String) {
    world.algorithms.rows = vec![parse_numbers(&bottom)];
}

#[when(expr = "I descend the bowl from {string}")]
fn descend(world: &mut CoreWorld, start: String) {
    let result = descend_bowl(world, &start);
    let end = numbers_text(&result.point);
    let manner = if result.is_settled {
        "settled"
    } else {
        "not settled"
    };
    world.algorithms.keep([(
        "end",
        format!("{end} after {} steps, {manner}", result.step_count),
    )]);
    if result.is_settled {
        world.algorithms.keep([("settled", end)]);
    }
}

#[when(expr = "I descend to the samples {string} from {string}")]
fn descend_samples(world: &mut CoreWorld, samples: String, start: String) {
    let end = descend_to_samples(world, &samples, &start);
    world.algorithms.keep([("end", numbers_text(&end))]);
}

#[then(expr = "the descent should end at {string}")]
fn descent_ends(world: &mut CoreWorld, end: String) {
    assert_eq!(world.algorithms.result("end"), end);
}

#[then(expr = "the descent should have settled at {string}")]
fn descent_settled(world: &mut CoreWorld, point: String) {
    assert!(is_near(world.algorithms.result("settled"), &point));
}

#[then(expr = "descending the bowl from {string} should fail with {string}")]
fn descent_fails(world: &mut CoreWorld, start: String, message: String) {
    assert_eq!(panic_message(|| descend_bowl(world, &start)), message);
}

#[then(expr = "descending to the samples {string} from {string} should fail with {string}")]
fn descent_to_samples_fails(
    world: &mut CoreWorld,
    samples: String,
    start: String,
    message: String,
) {
    let actual = panic_message(|| descend_to_samples(world, &samples, &start));
    assert_eq!(actual, message);
}

#[given(expr = "the row of costs {string}")]
fn row_of_costs(world: &mut CoreWorld, costs: String) {
    world.algorithms.rows = vec![parse_numbers(&costs)];
}

#[when(expr = "I anneal from place {int}")]
fn annealing(world: &mut CoreWorld, start: usize) {
    let RatedState { state, cost } = anneal(world, start);
    let best = format!("{state} at {}", rounded_text(cost));
    world.algorithms.keep([("best", best)]);
}

#[then(expr = "the best state should be {string} at a cost of {float}")]
fn best_state(world: &mut CoreWorld, state: String, cost: f64) {
    let expected = format!("{state} at {}", rounded_text(cost));
    assert_eq!(world.algorithms.result("best"), expected);
}

#[then(expr = "annealing from place {int} should fail with {string}")]
fn annealing_fails(world: &mut CoreWorld, start: usize, message: String) {
    assert_eq!(panic_message(|| anneal(world, start)), message);
}
