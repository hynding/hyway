use super::episode::{walk_episode, EpisodeLearner, EpisodeStep};
use super::value_iteration::highest;
use super::{DecisionOutcome, DecisionProcess, QLearningOptions};
use crate::assertions::assert_between;
use crate::data_structures::arrays::{highest_index, random_item};
use crate::math::random::Rng;

/// Q-learning: finds what each action is worth in each state by trying them, without knowing the
/// rules of the world; `getQLearning` in hyway/core. Gives a row per state, a number per action;
/// [`best_actions`](super::best_actions) picks from it.
///
/// # Panics
/// When an option is unusable, with a message that names it, or an action has no possible outcome
/// ("an action must have a possible outcome").
pub fn q_learning<O: Fn(usize, usize) -> Vec<DecisionOutcome>>(
    process: &DecisionProcess<O>,
    options: QLearningOptions,
    rng: &mut impl Rng,
) -> Vec<Vec<f64>> {
    options.episodes.assert_usable();
    assert_between(options.exploration_rate, (0.0, 1.0), "exploration rate");
    let mut learner = QLearner {
        actions: (0..process.action_count).collect(),
        rows: process.zero_rows(),
        options,
    };
    for _ in 0..options.episodes.episode_count {
        walk_episode((process, options.episodes.max_steps), &mut learner, rng);
    }
    learner.rows
}

struct QLearner {
    actions: Vec<usize>,
    /// What each action is known to be worth: a row per state.
    rows: Vec<Vec<f64>>,
    options: QLearningOptions,
}

impl EpisodeLearner for QLearner {
    fn action(&self, state: usize, rng: &mut impl Rng) -> usize {
        let chosen = if rng.next_f64() < self.options.exploration_rate {
            random_item(&self.actions, rng).copied()
        } else {
            highest_index(&self.rows[state])
        };
        chosen.unwrap_or(0)
    }

    fn learn(&mut self, step: EpisodeStep) {
        let options = self.options.episodes;
        let later = step
            .next
            .map_or(0.0, |next| options.discount * highest(&self.rows[next]));
        let value = &mut self.rows[step.state][step.action];
        *value += options.learning_rate * (step.reward + later - *value);
    }
}
