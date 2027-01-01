use super::EpisodeOptions;

/// How Q-learning goes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct QLearningOptions {
    /// The episodes it learns from.
    pub episodes: EpisodeOptions,
    /// The share of steps that try any action instead of the best one known. Default 0.1.
    pub exploration_rate: f64,
}

impl Default for QLearningOptions {
    fn default() -> Self {
        Self {
            episodes: EpisodeOptions::default(),
            exploration_rate: 0.1,
        }
    }
}
