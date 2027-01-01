use super::DecisionOutcome;

/// A world to act in (a Markov decision process): states and actions are numbers from 0, and what an
/// action leads to depends on nothing but the state it is taken in.
#[derive(Clone, Copy, Debug)]
pub struct DecisionProcess<O> {
    /// How many states there are.
    pub state_count: usize,
    /// How many actions each state has.
    pub action_count: usize,
    /// The state each episode starts in.
    pub start: usize,
    /// Every way an action may turn out in a state: `outcomes(state, action)`.
    pub outcomes: O,
}

impl<O: Fn(usize, usize) -> Vec<DecisionOutcome>> DecisionProcess<O> {
    /// A row per state with a 0 per action.
    pub(super) fn zero_rows(&self) -> Vec<Vec<f64>> {
        vec![vec![0.0; self.action_count]; self.state_count]
    }
}
