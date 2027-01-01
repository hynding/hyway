use super::episode::{walk_episode, EpisodeLearner, EpisodeStep};
use super::preferences::{preferred_action, raise_preferences};
use super::{ActorCriticOptions, DecisionOutcome, DecisionProcess};
use crate::assertions::assert_positive;
use crate::math::random::Rng;

/// What actor–critic learnt.
#[derive(Clone, Debug, PartialEq)]
pub struct ActorCritic {
    /// A row per state, a number per action: [`softmax`](crate::math::statistics::softmax) of a row
    /// gives the chances to act by.
    pub preferences: Vec<Vec<f64>>,
    /// What the critic expects to come from each state.
    pub values: Vec<f64>,
}

impl ActorCritic {
    /// Actor–critic: a critic learns what to expect from each state, and after every step the actor
    /// prefers what turned out better than the critic expected; `getActorCritic` in hyway/core. It
    /// need not wait for an episode's end.
    ///
    /// # Panics
    /// When an option is unusable, with a message that names it, or an action has no possible
    /// outcome ("an action must have a possible outcome").
    pub fn new<O: Fn(usize, usize) -> Vec<DecisionOutcome>>(
        process: &DecisionProcess<O>,
        options: ActorCriticOptions,
        rng: &mut impl Rng,
    ) -> Self {
        options.episodes.assert_usable();
        assert_positive(options.critic_learning_rate, "critic learning rate");
        let mut learner = ActorCriticLearner {
            learnt: Self {
                preferences: process.zero_rows(),
                values: vec![0.0; process.state_count],
            },
            options,
        };
        for _ in 0..options.episodes.episode_count {
            walk_episode((process, options.episodes.max_steps), &mut learner, rng);
        }
        learner.learnt
    }
}

struct ActorCriticLearner {
    learnt: ActorCritic,
    options: ActorCriticOptions,
}

impl EpisodeLearner for ActorCriticLearner {
    fn action(&self, state: usize, rng: &mut impl Rng) -> usize {
        preferred_action(&self.learnt.preferences[state], rng)
    }

    fn learn(&mut self, step: EpisodeStep) {
        let ActorCritic {
            preferences,
            values,
        } = &mut self.learnt;
        let episodes = self.options.episodes;
        let later = step
            .next
            .map_or(0.0, |next| episodes.discount * values[next]);
        let surprise = step.reward + later - values[step.state];
        values[step.state] += self.options.critic_learning_rate * surprise;
        let amount = episodes.learning_rate * surprise;
        raise_preferences(&mut preferences[step.state], step.action, amount);
    }
}
