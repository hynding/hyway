use super::HiddenMarkovModel;
use crate::math::linear_algebra::{dot_product, transposed_matrix};

/// What observations tell about the states behind them.
#[derive(Clone, Debug, PartialEq)]
pub struct StateProbabilities {
    /// A row per observation: the chance of each state at its time.
    pub probabilities: Vec<Vec<f64>>,
    /// From each state to each: how many times it is expected to have gone that way.
    pub transition_counts: Vec<Vec<f64>>,
    /// The logarithm of the chance that the model shows these observations.
    pub log_likelihood: f64,
}

impl StateProbabilities {
    /// How likely each state is at each time, by all that was seen before and after it (the
    /// forward–backward algorithm); `getStateProbabilities` in hyway/core. `None` when the model
    /// cannot show the observations.
    ///
    /// # Panics
    /// When an observation is no symbol, with "observations must be symbols of the model".
    #[must_use]
    pub fn new(model: &HiddenMarkovModel, observations: &[usize]) -> Option<Self> {
        let symbol_chances = model.symbol_chances(observations);
        let (rows, scales) = forward_pass(model, &symbol_chances)?;
        let mut transition_counts = vec![vec![0.0; model.start.len()]; model.start.len()];
        // How much likelier what comes after makes each state; nothing comes after the last.
        let mut backward = vec![1.0; model.start.len()];
        let mut probabilities = Vec::with_capacity(rows.len());
        for (time, row) in rows.iter().enumerate().rev() {
            let pairs = row.iter().zip(&backward);
            probabilities.push(pairs.map(|(value, after)| value * after).collect());
            if time == 0 {
                break;
            }
            let pairs = symbol_chances[time].iter().zip(&backward);
            let shown: Vec<f64> = pairs
                .map(|(chance, after)| chance * after / scales[time])
                .collect();
            add_flow(&mut transition_counts, model, (&rows[time - 1], &shown));
            let ways = model.transitions.iter();
            backward = ways.map(|ways| dot_product(ways, &shown)).collect();
        }
        probabilities.reverse();
        Some(Self {
            probabilities,
            transition_counts,
            log_likelihood: scales.iter().fold(0.0, |sum, scale| sum + scale.ln()),
        })
    }
}

/// How likely each state is by what was seen so far, a row per observation, and the chance of each
/// observation after those before it. `None` when one of them cannot be.
fn forward_pass(
    model: &HiddenMarkovModel,
    symbol_chances: &[Vec<f64>],
) -> Option<(Vec<Vec<f64>>, Vec<f64>)> {
    let arrivals = transposed_matrix(&model.transitions);
    let mut rows = Vec::with_capacity(symbol_chances.len());
    let mut scales = Vec::with_capacity(symbol_chances.len());
    let mut expected = model.start.clone();
    for chances in symbol_chances {
        let pairs = chances.iter().zip(&expected);
        let mut row: Vec<f64> = pairs.map(|(chance, state)| chance * state).collect();
        let scale = row.iter().fold(0.0, |sum, value| sum + value);
        if scale == 0.0 {
            return None;
        }
        for value in &mut row {
            *value /= scale;
        }
        expected = arrivals
            .iter()
            .map(|ways| dot_product(ways, &row))
            .collect();
        rows.push(row);
        scales.push(scale);
    }
    Some((rows, scales))
}

/// Adds how often each way is expected to have been gone between two times.
fn add_flow(
    counts: &mut [Vec<f64>],
    model: &HiddenMarkovModel,
    (earlier, shown): (&[f64], &[f64]),
) {
    let leaving = earlier.iter().zip(&model.transitions);
    for (row, (state, ways)) in counts.iter_mut().zip(leaving) {
        for (count, (chance, after)) in row.iter_mut().zip(ways.iter().zip(shown)) {
            *count += state * chance * after;
        }
    }
}
