use super::episode::{walk_episode, EpisodeLearner, EpisodeStep};
use super::preferences::{preferred_action, raise_preferences};
use super::{DecisionOutcome, DecisionProcess, EpisodeOptions};
use crate::math::random::Rng;

/// A policy gradient method (REINFORCE): after each episode, prefers the actions taken in it by how
/// much reward came after them; `getPolicyGradient` in hyway/core. Gives a row of preferences per
/// state; [`softmax`](crate::math::statistics::softmax) of a row gives the chances to act by.
///
/// # Panics
/// When an option is unusable, with a message that names it, or an action has no possible outcome
/// ("an action must have a possible outcome").
pub fn policy_gradient<O: Fn(usize, usize) -> Vec<DecisionOutcome>>(
    process: &DecisionProcess<O>,
    options: EpisodeOptions,
    rng: &mut impl Rng,
) -> Vec<Vec<f64>> {
    options.assert_usable();
    let mut learner = PolicyLearner {
        rows: process.zero_rows(),
        steps: Vec::new(),
    };
    for _ in 0..options.episode_count {
        walk_episode((process, options.max_steps), &mut learner, rng);
        learner.learn_episode(options);
    }
    learner.rows
}

struct PolicyLearner {
    /// The preferences: a row per state.
    rows: Vec<Vec<f64>>,
    /// The steps of the episode so far.
    steps: Vec<EpisodeStep>,
}

impl PolicyLearner {
    /// Learns from the whole episode, from its end back, and forgets it.
    fn learn_episode(&mut self, options: EpisodeOptions) {
        let mut later = 0.0;
        for step in self.steps.drain(..).rev() {
            later = step.reward + options.discount * later;
            let row = &mut self.rows[step.state];
            raise_preferences(row, step.action, options.learning_rate * later);
        }
    }
}

impl EpisodeLearner for PolicyLearner {
    fn action(&self, state: usize, rng: &mut impl Rng) -> usize {
        preferred_action(&self.rows[state], rng)
    }

    fn learn(&mut self, step: EpisodeStep) {
        self.steps.push(step);
    }
}
