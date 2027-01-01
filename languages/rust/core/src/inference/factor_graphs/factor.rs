use crate::math::statistics::shares;

/// How well states of a few variables go together.
#[derive(Clone, Debug, PartialEq)]
pub struct Factor {
    /// The variables, each by its place in the graph.
    pub variables: Vec<usize>,
    /// A weight of at least 0 for each combination of their states: the last variable changes from
    /// one to the next, as the digits of a number do.
    pub weights: Vec<f64>,
}

impl Factor {
    /// Panics unless there is a weight for each combination of states.
    pub(super) fn assert_fits(&self, state_counts: &[usize]) {
        let variables = self.variables.iter();
        let counts = variables.map(|&variable| state_counts.get(variable).copied());
        let combinations: Option<usize> = counts.product();
        assert!(
            combinations == Some(self.weights.len()),
            "a factor must have a weight for each combination of states"
        );
    }

    /// What the factor says about each of its variables (a chance per state), when `incoming` is
    /// what all others say about them; `getFactorMessages` in hyway/core.
    pub(super) fn messages(&self, incoming: &[Vec<f64>]) -> Vec<Vec<f64>> {
        let mut totals: Vec<Vec<f64>> = incoming.iter().map(|said| vec![0.0; said.len()]).collect();
        let mut states = vec![0; incoming.len()];
        for weight in &self.weights {
            for (target, total) in totals.iter_mut().enumerate() {
                // A variable is told nothing of what it said itself.
                let others = incoming.iter().zip(&states).enumerate();
                let others = others.filter(|(place, _)| *place != target);
                total[states[target]] +=
                    others.fold(*weight, |known, (_, (said, &state))| known * said[state]);
            }
            advance(&mut states, incoming);
        }
        totals.iter().map(|total| possible_shares(total)).collect()
    }
}

/// Goes on to the next combination of states, as a counter does: the last one first.
fn advance(states: &mut [usize], incoming: &[Vec<f64>]) {
    for (state, said) in states.iter_mut().zip(incoming).rev() {
        *state += 1;
        if *state < said.len() {
            return;
        }
        *state = 0;
    }
}

/// The chances as shares of their sum.
///
/// # Panics
/// When nothing has a chance, with "the factors rule out every combination of states".
pub(super) fn possible_shares(chances: &[f64]) -> Vec<f64> {
    shares(chances).expect("the factors rule out every combination of states")
}
