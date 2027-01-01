use cucumber::{given, then, when};
use hyway_core::inference::markov_chains::{
    MetropolisOptions, MetropolisProblem, MetropolisSamples,
};
use hyway_core::math::random::Rng;

use super::parsing::{parse_counts, rounded_text, NumberOptions};
use crate::steps::machine_learning::parsing::{panic_message, parse_numbers};
use crate::world::{join, CoreWorld, ScenarioRng};

/// How close the shares of drawn states have to come to their weights'.
const NEARNESS: f64 = 0.02;

fn as_number(count: usize) -> f64 {
    f64::from(u32::try_from(count).expect("a scenario draws few states"))
}

fn draw(world: &mut CoreWorld, start: usize) -> MetropolisSamples<Option<usize>> {
    let weights = &world.algorithms.rows[0];
    let problem = MetropolisProblem {
        start: Some(start),
        log_weight: |place: &Option<usize>| {
            let weight = place.and_then(|place| weights.get(place));
            weight.copied().unwrap_or(0.0).ln()
        },
        // There is no place before the first, and none is as good as one without a weight.
        candidate: |place: &Option<usize>, rng: &mut ScenarioRng| {
            let is_back = rng.next_f64() < 0.5;
            place.and_then(|place| {
                if is_back {
                    place.checked_sub(1)
                } else {
                    Some(place + 1)
                }
            })
        },
    };
    let rows = NumberOptions(&world.data_formats.options);
    let defaults = MetropolisOptions::default();
    let options = MetropolisOptions {
        sample_count: rows.count("sample count", defaults.sample_count),
        burn_in_count: rows.count("burn in count", defaults.burn_in_count),
        steps_per_sample: rows.count("steps per sample", defaults.steps_per_sample),
    };
    MetropolisSamples::new(problem, options, &mut world.machine_learning.rng)
}

#[given(expr = "the row of weights {string}")]
fn row_of_weights(world: &mut CoreWorld, weights: String) {
    world.algorithms.rows = vec![parse_numbers(&weights)];
}

#[when(expr = "I draw states from place {int}")]
fn draw_states(world: &mut CoreWorld, start: usize) {
    let drawn = draw(world, start);
    world.algorithms.keep([
        ("states", join(drawn.samples.into_iter().flatten())),
        ("accepted share", rounded_text(drawn.accepted_share)),
    ]);
}

#[then(expr = "the drawn states should be {string}")]
fn drawn_states_are(world: &mut CoreWorld, expected: String) {
    assert_eq!(world.algorithms.result("states"), expected);
}

#[then(expr = "the accepted share should be {float}")]
fn accepted_share_is(world: &mut CoreWorld, expected: f64) {
    let share = world.algorithms.result("accepted share");
    assert_eq!(share, rounded_text(expected));
}

#[then(expr = "the drawn states should have about the shares {string}")]
fn drawn_states_have_shares(world: &mut CoreWorld, expected_shares: String) {
    let states = parse_counts(world.algorithms.result("states"));
    for (place, share) in parse_numbers(&expected_shares).into_iter().enumerate() {
        let count = states.iter().filter(|&&state| state == place).count();
        let drawn = as_number(count) / as_number(states.len());
        assert!(
            (drawn - share).abs() < NEARNESS,
            "{place}: {drawn} is not about {share}"
        );
    }
}

#[then(expr = "drawing states from place {int} should fail with {string}")]
fn drawing_fails(world: &mut CoreWorld, start: usize, message: String) {
    assert_eq!(panic_message(|| draw(world, start)), message);
}
