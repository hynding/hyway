use super::{NetworkTraining, TrainableNetwork};
use crate::math::random::Rng;
use crate::optimization::descent::{
    stochastic_gradient_descent, StochasticDescentOptions, StochasticDescentProblem,
};

/// A network of either kind after it learnt, by stochastic gradient descent on its weights;
/// `getTrainedNetwork` in hyway/core.
///
/// # Panics
/// When the training set is unusable, a sample or a target does not fit the network, or the descent
/// cannot be made, see [`stochastic_gradient_descent`].
pub fn trained_network<N: TrainableNetwork>(
    training: &NetworkTraining<'_, N>,
    options: StochasticDescentOptions,
    rng: &mut impl Rng,
) -> N {
    let NetworkTraining {
        network,
        training_set,
    } = training;
    training_set.feature_count();
    let problem = StochasticDescentProblem {
        start: network.weights(),
        sample_count: training_set.samples.len(),
        sample_gradient: |weights: &[f64], index: usize| {
            let example = (
                training_set.samples[index].as_slice(),
                training_set.labels[index].as_slice(),
            );
            network.gradient(weights, example)
        },
    };
    network.with_weights(stochastic_gradient_descent(&problem, options, rng))
}
