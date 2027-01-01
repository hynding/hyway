//! What networks of either kind make of the weights of a neuron: its bias first, then one for each
//! input.

use crate::math::random::Rng;

/// What a neuron is told: its bias, and the inputs by its weights; `getWeightedSum` in hyway/core.
pub(super) fn weighted_sum(weights: &[f64], inputs: &[f64]) -> f64 {
    let pairs = inputs.iter().zip(&weights[1..]);
    pairs.fold(weights[0], |sum, (input, weight)| sum + input * weight)
}

/// For each neuron, a bias of 0 and a random weight for each input, at most `bound` from 0;
/// `getRandomWeights` in hyway/core.
pub(super) fn random_weights(
    (neuron_count, input_count): (usize, usize),
    bound: f64,
    rng: &mut impl Rng,
) -> Vec<f64> {
    let places = 0..neuron_count * (input_count + 1);
    places
        .map(|place| {
            if place.is_multiple_of(input_count + 1) {
                0.0
            } else {
                bound * (2.0 * rng.next_f64() - 1.0)
            }
        })
        .collect()
}

/// How far each output is above its target; `getOutputErrors` in hyway/core.
///
/// # Panics
/// When a target has not a number for each output, see [`assert_target`].
pub(super) fn output_errors(outputs: &[f64], target: &[f64]) -> Vec<f64> {
    assert_target(outputs, target);
    let pairs = outputs.iter().zip(target);
    pairs.map(|(output, target)| output - target).collect()
}

/// Panics unless a target has a number for each output, with the message of hyway/core.
pub(super) fn assert_target(outputs: &[f64], target: &[f64]) {
    assert!(
        target.len() == outputs.len(),
        "target must have as many numbers as the network has outputs"
    );
}

/// Panics unless a sample has a feature for each input, with the message of hyway/core.
pub(super) fn assert_sample(sample: &[f64], input_count: usize) {
    assert!(
        sample.len() == input_count,
        "sample must have as many features as the network has inputs"
    );
}
