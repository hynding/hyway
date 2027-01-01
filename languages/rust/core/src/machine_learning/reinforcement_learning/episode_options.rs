use crate::assertions::{assert_between, assert_positive};

/// How something learns from episodes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct EpisodeOptions {
    /// Default 500.
    pub episode_count: usize,
    /// The most steps before an episode is given up. Default 100.
    pub max_steps: usize,
    /// What a reward one step later is worth, from 0 to 1. Default 0.9.
    pub discount: f64,
    /// How far each step moves what is learnt, above 0. Default 0.1.
    pub learning_rate: f64,
}

impl Default for EpisodeOptions {
    fn default() -> Self {
        Self {
            episode_count: 500,
            max_steps: 100,
            discount: 0.9,
            learning_rate: 0.1,
        }
    }
}

impl EpisodeOptions {
    /// Panics with the messages of hyway/core when an option is unusable.
    pub(super) fn assert_usable(&self) {
        assert_between(self.discount, (0.0, 1.0), "discount");
        assert_positive(self.learning_rate, "learning rate");
    }
}
