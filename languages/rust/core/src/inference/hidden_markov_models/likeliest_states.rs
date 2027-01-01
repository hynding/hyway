use super::HiddenMarkovModel;
use crate::data_structures::arrays::highest_index;

/// The likeliest way through the states behind the observations, a state for each (the Viterbi
/// algorithm); `getLikeliestStates` in hyway/core. `None` when the model cannot show them. The lowest
/// state wins a tie.
///
/// # Panics
/// When an observation is no symbol, with "observations must be symbols of the model".
#[must_use]
pub fn likeliest_states(model: &HiddenMarkovModel, observations: &[usize]) -> Option<Vec<usize>> {
    let symbol_chances = model.symbol_chances(observations);
    let Some((first, later)) = symbol_chances.split_first() else {
        return Some(Vec::new());
    };
    let logarithms =
        |row: &Vec<f64>| -> Vec<f64> { row.iter().map(|chance| chance.ln()).collect() };
    let steps: Vec<Vec<f64>> = model.transitions.iter().map(logarithms).collect();
    // How likely the best way to each state is, as a logarithm.
    let starts = model.start.iter().zip(first);
    let mut likelihoods: Vec<f64> = starts
        .map(|(start, chance)| start.ln() + chance.ln())
        .collect();
    // The state before each on the best way to it.
    let mut previous: Vec<Vec<usize>> = Vec::with_capacity(later.len());
    for chances in later {
        let (next, from): (Vec<f64>, Vec<usize>) = chances
            .iter()
            .enumerate()
            .map(|(state, chance)| {
                let (likelihood, before) = best_way(&likelihoods, &steps, state);
                (likelihood + chance.ln(), before)
            })
            .unzip();
        likelihoods = next;
        previous.push(from);
    }
    let last = highest_index(&likelihoods)?;
    if likelihoods[last] == f64::NEG_INFINITY {
        return None;
    }
    let mut states = vec![last];
    for from in previous.iter().rev() {
        states.push(from[states[states.len() - 1]]);
    }
    states.reverse();
    Some(states)
}

/// How likely the best way on to `state` is, and the state it comes from.
fn best_way(likelihoods: &[f64], steps: &[Vec<f64>], state: usize) -> (f64, usize) {
    let pairs = likelihoods.iter().zip(steps);
    let ways: Vec<f64> = pairs
        .map(|(likelihood, row)| likelihood + row[state])
        .collect();
    let before = highest_index(&ways).unwrap_or(0);
    (ways[before], before)
}
