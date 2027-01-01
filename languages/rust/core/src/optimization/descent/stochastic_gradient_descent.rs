use super::motion::{Motion, Pace};
use super::{StochasticDescentOptions, StochasticDescentProblem};
use crate::assertions::assert_at_least;
use crate::data_structures::arrays::shuffled_array;
use crate::math::count_as_number;
use crate::math::random::Rng;

impl<SampleGradient: Fn(&[f64], usize) -> Vec<f64>> StochasticDescentProblem<'_, SampleGradient> {
    /// The mean slope at `point` over the samples of a batch.
    fn batch_gradient(&self, point: &[f64], batch: &[usize]) -> Vec<f64> {
        let mut gradient = vec![0.0; point.len()];
        for &sample in batch {
            let slopes = (self.sample_gradient)(point, sample);
            for (sum, slope) in gradient.iter_mut().zip(slopes) {
                *sum += slope;
            }
        }
        for sum in &mut gradient {
            *sum /= count_as_number(batch.len());
        }
        gradient
    }
}

/// Stochastic gradient descent: steps down the slope of a few samples at a time, so it moves often and
/// not always straight down. Each epoch goes through all samples once, shuffled anew. Gives the point
/// it ends at.
///
/// # Panics
/// When the learning rate is not above 0, the momentum is not between 0 and 1, there are no samples
/// or the batch size is 0.
pub fn stochastic_gradient_descent(
    problem: &StochasticDescentProblem<'_, impl Fn(&[f64], usize) -> Vec<f64>>,
    options: StochasticDescentOptions,
    rng: &mut impl Rng,
) -> Vec<f64> {
    let pace = Pace::new(options.learning_rate, options.momentum);
    assert_at_least(options.batch_size, 1, "batch size");
    assert_at_least(problem.sample_count, 1, "sample count");
    let samples: Vec<usize> = (0..problem.sample_count).collect();
    let mut motion = Motion::at_rest(problem.start);
    for _ in 0..options.epoch_count {
        for batch in shuffled_array(&samples, rng).chunks(options.batch_size) {
            let gradient = problem.batch_gradient(&motion.point, batch);
            motion.step(&gradient, pace);
        }
    }
    motion.point
}
