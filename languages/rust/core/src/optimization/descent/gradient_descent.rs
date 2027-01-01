use super::motion::{Motion, Pace};
use super::{DescentProblem, DescentResult, GradientDescentOptions};

/// Gradient descent: steps down the slope until the ground is level or the steps run out. It ends in
/// the valley it starts in, which need not be the lowest.
///
/// # Panics
/// When the learning rate is not above 0 ("learning rate must be above 0"), the momentum is not
/// between 0 and 1, or a gradient does not have as many numbers as the point.
pub fn gradient_descent(
    problem: &DescentProblem<'_, impl Fn(&[f64]) -> Vec<f64>>,
    options: GradientDescentOptions,
) -> DescentResult {
    let pace = Pace::new(options.learning_rate, options.momentum);
    let mut motion = Motion::at_rest(problem.start);
    for step_count in 0..options.max_steps {
        let gradient = (problem.gradient)(&motion.point);
        let steepness = gradient.iter().map(|slope| slope * slope).sum::<f64>();
        if steepness.sqrt() <= options.tolerance {
            return DescentResult {
                point: motion.point,
                step_count,
                is_settled: true,
            };
        }
        motion.step(&gradient, pace);
    }
    DescentResult {
        point: motion.point,
        step_count: options.max_steps,
        is_settled: false,
    }
}
