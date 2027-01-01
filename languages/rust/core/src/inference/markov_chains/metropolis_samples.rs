use super::{MetropolisOptions, MetropolisProblem};
use crate::math::count_as_number;
use crate::math::random::Rng;

/// States drawn by a walk among them.
#[derive(Clone, Debug, PartialEq)]
pub struct MetropolisSamples<S> {
    /// The states that were kept, in order.
    pub samples: Vec<S>,
    /// The share of steps that went somewhere; a quarter to a half is usually best.
    pub accepted_share: f64,
}

impl<S: Clone> MetropolisSamples<S> {
    /// Markov chain Monte Carlo (the Metropolis algorithm): draws states by their weights alone,
    /// without knowing what the weights add up to; `getMetropolisSamples` in hyway/core. Walks from
    /// state to state: always to a likelier one, and to a less likely one as often as its weight
    /// says. Each step draws its candidate, then one random number.
    ///
    /// # Panics
    /// When `sample_count` or `steps_per_sample` is 0, with a message that names it.
    pub fn new<R: Rng>(
        problem: MetropolisProblem<S, impl Fn(&S) -> f64, impl Fn(&S, &mut R) -> S>,
        options: MetropolisOptions,
        rng: &mut R,
    ) -> Self {
        options.assert_usable();
        let mut state = problem.start;
        let mut log_weight = (problem.log_weight)(&state);
        let mut accepted_count = 0;
        let mut samples = Vec::with_capacity(options.sample_count);
        let step_count = options.burn_in_count + options.sample_count * options.steps_per_sample;
        for step in 1..=step_count {
            let candidate = (problem.candidate)(&state, rng);
            let candidate_weight = (problem.log_weight)(&candidate);
            if rng.next_f64().ln() < candidate_weight - log_weight {
                state = candidate;
                log_weight = candidate_weight;
                accepted_count += 1;
            }
            let kept_steps = step.saturating_sub(options.burn_in_count);
            if kept_steps > 0 && kept_steps.is_multiple_of(options.steps_per_sample) {
                samples.push(state.clone());
            }
        }
        Self {
            samples,
            accepted_share: count_as_number(accepted_count) / count_as_number(step_count),
        }
    }
}
