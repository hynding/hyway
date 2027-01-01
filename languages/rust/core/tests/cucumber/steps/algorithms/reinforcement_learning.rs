use cucumber::{given, then, when};
use hyway_core::machine_learning::reinforcement_learning::{
    best_actions, policy_gradient, q_learning, value_iteration, ActorCritic, ActorCriticOptions,
    DecisionOutcome, DecisionProcess, EpisodeOptions, QLearningOptions, ValueIterationOptions,
};

use super::parsing::{matrix_text, numbers_text, NumberOptions};
use crate::steps::machine_learning::parsing::panic_message;
use crate::world::{join, CoreWorld, PlaceRow};

/// The row of places: a step back or on, which fails to move by the chance that is left.
fn row_outcomes(row: PlaceRow, state: usize, action: usize) -> Vec<DecisionOutcome> {
    let next = if action == 0 {
        state.saturating_sub(1)
    } else {
        state + 1
    };
    let is_done = next == row.place_count - 1;
    vec![
        DecisionOutcome {
            probability: row.step_chance,
            state: next,
            reward: if is_done { 1.0 } else { 0.0 },
            is_done,
        },
        DecisionOutcome {
            probability: row.slip_chance,
            state,
            reward: 0.0,
            is_done: false,
        },
    ]
}

fn episode_options(rows: &NumberOptions<'_>) -> EpisodeOptions {
    let defaults = EpisodeOptions::default();
    EpisodeOptions {
        episode_count: rows.count("episode count", defaults.episode_count),
        max_steps: rows.count("max steps", defaults.max_steps),
        discount: rows.number("discount", defaults.discount),
        learning_rate: rows.number("learning rate", defaults.learning_rate),
    }
}

fn value_iteration_options(rows: &NumberOptions<'_>) -> ValueIterationOptions {
    let defaults = ValueIterationOptions::default();
    ValueIterationOptions {
        discount: rows.number("discount", defaults.discount),
        max_rounds: rows.count("max rounds", defaults.max_rounds),
        ..defaults
    }
}

/// What a method learnt: what its rows are, the rows, and what it expects from each state.
type Learnt = (&'static str, Vec<Vec<f64>>, Vec<f64>);

fn learn_to_act(world: &mut CoreWorld, method: &str) -> Learnt {
    let row = world.algorithms.row;
    let process = DecisionProcess {
        state_count: row.place_count - 1,
        action_count: 2,
        start: 0,
        outcomes: |state, action| row_outcomes(row, state, action),
    };
    let options = NumberOptions(&world.data_formats.options);
    let episodes = episode_options(&options);
    let rng = &mut world.machine_learning.rng;
    match method {
        "value iteration" => {
            let rows = value_iteration(&process, value_iteration_options(&options));
            ("action values", rows, Vec::new())
        }
        "q learning" => {
            let options = QLearningOptions {
                episodes,
                exploration_rate: options.number("exploration rate", 0.1),
            };
            let rows = q_learning(&process, options, rng);
            ("action values", rows, Vec::new())
        }
        "policy gradient" => {
            let rows = policy_gradient(&process, episodes, rng);
            ("preferences", rows, Vec::new())
        }
        "actor critic" => {
            let options = ActorCriticOptions {
                episodes,
                critic_learning_rate: options.number("critic learning rate", 0.1),
            };
            let learnt = ActorCritic::new(&process, options, rng);
            ("preferences", learnt.preferences, learnt.values)
        }
        other => panic!("unknown method {other:?}"),
    }
}

#[given(expr = "a row of {int} places")]
fn row_of_places(world: &mut CoreWorld, place_count: usize) {
    row_that_slips(world, place_count, 0.0);
}

#[given(expr = "a row of {int} places where {float} of the steps slip")]
fn row_that_slips(world: &mut CoreWorld, place_count: usize, slip_chance: f64) {
    world.algorithms.row = PlaceRow {
        place_count,
        step_chance: 1.0 - slip_chance,
        slip_chance,
    };
}

#[given(expr = "a row of {int} places where no step is possible")]
fn row_without_steps(world: &mut CoreWorld, place_count: usize) {
    world.algorithms.row = PlaceRow {
        place_count,
        ..PlaceRow::default()
    };
}

#[when(expr = "I learn to act by {string}")]
fn learn(world: &mut CoreWorld, method: String) {
    let (name, rows, values) = learn_to_act(world, &method);
    world.algorithms.keep([
        (name, matrix_text(&rows)),
        ("best actions", join(best_actions(&rows))),
        ("state values", numbers_text(&values)),
    ]);
}

#[then(
    regex = r#"^the (action values|preferences|best actions|state values) should be "([^"]*)"$"#
)]
fn learnt_numbers(world: &mut CoreWorld, name: String, expected: String) {
    assert_eq!(world.algorithms.result(&name), expected);
}

#[then(expr = "learning to act by {string} should fail with {string}")]
fn learning_fails(world: &mut CoreWorld, method: String, message: String) {
    assert_eq!(panic_message(|| learn_to_act(world, &method)), message);
}
