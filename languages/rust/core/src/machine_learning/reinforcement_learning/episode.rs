use super::{DecisionOutcome, DecisionProcess};
use crate::data_structures::arrays::weighted_index;
use crate::math::random::Rng;

/// What one step of an episode brought.
#[derive(Clone, Copy, Debug)]
pub(super) struct EpisodeStep {
    pub state: usize,
    pub action: usize,
    pub reward: f64,
    /// The state it led to, or `None` when the episode ended.
    pub next: Option<usize>,
}

/// One that acts and learns from what comes of it.
pub(super) trait EpisodeLearner {
    fn action(&self, state: usize, rng: &mut impl Rng) -> usize;

    fn learn(&mut self, step: EpisodeStep);
}

/// Lets the learner act from the start until the episode ends or `max_steps` are taken, learning
/// from each step; `walkEpisode` in hyway/core.
///
/// # Panics
/// When no outcome of an action has a chance, with "an action must have a possible outcome".
pub(super) fn walk_episode<O: Fn(usize, usize) -> Vec<DecisionOutcome>>(
    (process, max_steps): (&DecisionProcess<O>, usize),
    learner: &mut impl EpisodeLearner,
    rng: &mut impl Rng,
) {
    let mut state = process.start;
    for _ in 0..max_steps {
        let action = learner.action(state, rng);
        let outcomes = (process.outcomes)(state, action);
        let chances: Vec<f64> = outcomes.iter().map(|outcome| outcome.probability).collect();
        let place = weighted_index(&chances, rng).expect("an action must have a possible outcome");
        let outcome = outcomes[place];
        learner.learn(EpisodeStep {
            state,
            action,
            reward: outcome.reward,
            next: (!outcome.is_done).then_some(outcome.state),
        });
        if outcome.is_done {
            return;
        }
        state = outcome.state;
    }
}
