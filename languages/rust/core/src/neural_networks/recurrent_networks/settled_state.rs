const MAX_ROUNDS: usize = 1000;
/// A change that counts as none.
const TOLERANCE: f64 = 1e-9;

/// What all neurons of a network tell once it stays the same.
#[derive(Clone, Debug, PartialEq)]
pub struct SettledState {
    /// What each neuron tells.
    pub values: Vec<f64>,
    /// Whether it does stay the same, or the rounds ran out.
    pub is_settled: bool,
}

impl SettledState {
    /// Works values out of themselves over and over, from 0, until they stay the same;
    /// `getSettledValues` in hyway/core.
    pub(super) fn of(count: usize, next_values: impl Fn(&[f64]) -> Vec<f64>) -> Self {
        let mut values = vec![0.0; count];
        for _ in 0..MAX_ROUNDS {
            let next = next_values(&values);
            let mut pairs = next.iter().zip(&values);
            let is_settled = pairs.all(|(value, before)| (value - before).abs() <= TOLERANCE);
            values = next;
            if is_settled {
                return Self { values, is_settled };
            }
        }
        let is_settled = false;
        Self { values, is_settled }
    }
}
