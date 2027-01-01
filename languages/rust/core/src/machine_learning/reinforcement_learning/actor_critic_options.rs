use super::EpisodeOptions;

/// How actor–critic goes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ActorCriticOptions {
    /// The episodes it learns from; the learning rate is the actor's.
    pub episodes: EpisodeOptions,
    /// How far each step moves the critic, above 0. Default 0.1.
    pub critic_learning_rate: f64,
}

impl Default for ActorCriticOptions {
    fn default() -> Self {
        Self {
            episodes: EpisodeOptions::default(),
            critic_learning_rate: 0.1,
        }
    }
}
