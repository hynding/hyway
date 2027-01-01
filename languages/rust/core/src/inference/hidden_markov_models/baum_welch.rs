use super::{BaumWelchOptions, BaumWelchResult, HiddenMarkovModel, StateProbabilities};
use crate::math::linear_algebra::transposed_matrix;
use crate::math::statistics::{mean, shares};

/// Baum–Welch: learns a hidden Markov model from sequences of observations alone, by putting `start`
/// right over and over; `getBaumWelch` in hyway/core. It ends at the best model near `start`, so
/// states that begin alike stay alike.
///
/// # Panics
/// When there are no sequences or an empty one ("sequences must not be empty"), an observation is no
/// symbol ("observations must be symbols of the model"), or the model cannot show a sequence ("the
/// model cannot show these observations").
#[must_use]
pub fn baum_welch(
    start: HiddenMarkovModel,
    sequences: &[Vec<usize>],
    options: BaumWelchOptions,
) -> BaumWelchResult {
    assert!(
        !sequences.is_empty() && !sequences.iter().any(Vec::is_empty),
        "sequences must not be empty"
    );
    let mut result = BaumWelchResult {
        model: start,
        log_likelihood: f64::NEG_INFINITY,
        is_settled: false,
    };
    for _ in 0..options.max_rounds {
        let (model, log_likelihood) = next_model(&result.model, sequences);
        result.model = model;
        result.is_settled = log_likelihood - result.log_likelihood <= options.tolerance;
        result.log_likelihood = log_likelihood;
        if result.is_settled {
            break;
        }
    }
    result
}

/// The model that fits best what the given one makes of the sequences, and how likely they were.
fn next_model(model: &HiddenMarkovModel, sequences: &[Vec<usize>]) -> (HiddenMarkovModel, f64) {
    let mut starts = Vec::with_capacity(sequences.len());
    let mut transitions = zeros_like(&model.transitions);
    let mut emissions = zeros_like(&model.emissions);
    let mut log_likelihood = 0.0;
    for observations in sequences {
        let states = StateProbabilities::new(model, observations)
            .expect("the model cannot show these observations");
        log_likelihood += states.log_likelihood;
        add_rows(&mut transitions, &states.transition_counts);
        for (&symbol, chances) in observations.iter().zip(&states.probabilities) {
            add_symbol(&mut emissions, symbol, chances);
        }
        starts.extend(states.probabilities.into_iter().next());
    }
    let start = transposed_matrix(&starts);
    let next = HiddenMarkovModel {
        start: start.iter().map(|chances| mean(chances)).collect(),
        transitions: rows_of_shares(&transitions, &model.transitions),
        emissions: rows_of_shares(&emissions, &model.emissions),
    };
    (next, log_likelihood)
}

fn zeros_like(rows: &[Vec<f64>]) -> Vec<Vec<f64>> {
    rows.iter().map(|row| vec![0.0; row.len()]).collect()
}

fn add_rows(counts: &mut [Vec<f64>], rows: &[Vec<f64>]) {
    let pairs = counts.iter_mut().flatten().zip(rows.iter().flatten());
    for (count, value) in pairs {
        *count += value;
    }
}

/// Counts a symbol for each state as much as it was the state's.
fn add_symbol(counts: &mut [Vec<f64>], symbol: usize, chances: &[f64]) {
    for (row, chance) in counts.iter_mut().zip(chances) {
        row[symbol] += chance;
    }
}

/// Each row of counts as shares of it. A state that is never met keeps the chances it has.
fn rows_of_shares(counts: &[Vec<f64>], known: &[Vec<f64>]) -> Vec<Vec<f64>> {
    let pairs = counts.iter().zip(known);
    pairs
        .map(|(row, known)| shares(row).unwrap_or_else(|| known.clone()))
        .collect()
}
