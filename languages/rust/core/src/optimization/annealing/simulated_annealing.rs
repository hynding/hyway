use super::{AnnealingOptions, AnnealingProblem};
use crate::assertions::assert_between;
use crate::math::random::Rng;
use crate::optimization::RatedState;

/// Whether a step that costs `rise` more is taken; one that costs no more always is, and draws nothing.
fn is_step_taken(rise: f64, temperature: f64, rng: &mut impl Rng) -> bool {
    rise <= 0.0 || (temperature > 0.0 && rng.next_f64() < (-rise / temperature).exp())
}

/// Simulated annealing: tries a neighbour at each step and takes it when it is better, or by a chance
/// that shrinks with the rise in cost and as the temperature falls, so that it can climb out of a
/// valley early on. Gives the best state it came to.
///
/// # Panics
/// When the start temperature is below 0 or the cooling rate not between 0 and 1, with "cooling rate
/// must be between 0 and 1".
pub fn simulated_annealing<State: Clone, R: Rng>(
    problem: AnnealingProblem<State, impl Fn(&State, &mut R) -> State, impl Fn(&State) -> f64>,
    options: AnnealingOptions,
    rng: &mut R,
) -> RatedState<State> {
    assert_between(
        options.start_temperature,
        (0.0, f64::INFINITY),
        "start temperature",
    );
    assert_between(options.cooling_rate, (0.0, 1.0), "cooling rate");
    let mut current = RatedState {
        cost: (problem.cost)(&problem.start),
        state: problem.start,
    };
    let mut best = current.clone();
    let mut temperature = options.start_temperature;
    for _ in 0..options.step_count {
        let state = (problem.neighbour)(&current.state, rng);
        let cost = (problem.cost)(&state);
        if is_step_taken(cost - current.cost, temperature, rng) {
            current = RatedState { state, cost };
        }
        if current.cost < best.cost {
            best.clone_from(&current);
        }
        temperature *= options.cooling_rate;
    }
    best
}
