use super::{DecisionOutcome, DecisionProcess, ValueIterationOptions};
use crate::assertions::assert_between;

/// What each action is worth in each state when the best ones follow it: a row per state, a number
/// per action; `getValueIteration` in hyway/core. Value iteration: works it out from the rules of the
/// world, without trying anything.
///
/// # Panics
/// When the discount is unusable, with "discount must be between 0 and 1".
#[must_use]
pub fn value_iteration<O: Fn(usize, usize) -> Vec<DecisionOutcome>>(
    process: &DecisionProcess<O>,
    options: ValueIterationOptions,
) -> Vec<Vec<f64>> {
    assert_between(options.discount, (0.0, 1.0), "discount");
    // Every outcome of every action in every state, asked for once.
    let outcomes_in = |state: usize| -> Vec<Vec<DecisionOutcome>> {
        let actions = 0..process.action_count;
        actions
            .map(|action| (process.outcomes)(state, action))
            .collect()
    };
    let table: Vec<_> = (0..process.state_count).map(outcomes_in).collect();
    let mut values = vec![0.0; process.state_count];
    let mut action_values = process.zero_rows();
    for _ in 0..options.max_rounds {
        for (row, actions) in action_values.iter_mut().zip(&table) {
            for (value, outcomes) in row.iter_mut().zip(actions) {
                *value = worth(outcomes, &values, options.discount);
            }
        }
        let mut change = 0.0_f64;
        for (value, row) in values.iter_mut().zip(&action_values) {
            let next = highest(row);
            change = change.max((next - *value).abs());
            *value = next;
        }
        if change <= options.tolerance {
            break;
        }
    }
    action_values
}

/// What outcomes are worth together, each by its chance.
fn worth(outcomes: &[DecisionOutcome], values: &[f64], discount: f64) -> f64 {
    outcomes.iter().fold(0.0, |sum, outcome| {
        let later = if outcome.is_done {
            0.0
        } else {
            discount * values[outcome.state]
        };
        sum + outcome.probability * (outcome.reward + later)
    })
}

/// The highest of some values.
pub(super) fn highest(values: &[f64]) -> f64 {
    values.iter().copied().fold(f64::NEG_INFINITY, f64::max)
}
