use super::{Particle, Swarm, SwarmOptions, SwarmProblem};
use crate::assertions::assert_at_least;
use crate::math::random::{random_number, Rng};
use crate::optimization::RatedState;

impl<Cost: Fn(&[f64]) -> f64> SwarmProblem<'_, Cost> {
    fn assert_usable(&self) {
        assert!(
            self.lows.len() == self.highs.len(),
            "lows and highs must have the same length"
        );
        assert!(
            self.lows
                .iter()
                .zip(self.highs)
                .all(|(low, high)| low <= high),
            "every low must be at most its high"
        );
    }

    fn rated(&self, point: &[f64]) -> RatedState<Vec<f64>> {
        RatedState {
            cost: (self.cost)(point),
            state: point.to_vec(),
        }
    }

    /// A resting particle at a random point within the bounds.
    fn new_particle(&self, rng: &mut impl Rng) -> Particle {
        let bounds = self.lows.iter().zip(self.highs);
        let point: Vec<f64> = bounds
            .map(|(&low, &high)| random_number(low, high, rng))
            .collect();
        Particle {
            velocity: vec![0.0; point.len()],
            best: self.rated(&point),
            point,
        }
    }
}

impl Particle {
    /// Turns the particle toward its own best point and the swarm's, each by a random share of its
    /// pull, and keeps some of its last move.
    fn steer(&mut self, (swarm_best, options): (&[f64], &SwarmOptions), rng: &mut impl Rng) {
        for (index, speed) in self.velocity.iter_mut().enumerate() {
            let value = self.point[index];
            let own = options.own_pull * rng.next_f64() * (self.best.state[index] - value);
            let shared = options.swarm_pull * rng.next_f64() * (swarm_best[index] - value);
            *speed = options.inertia * *speed + own + shared;
        }
    }

    /// Moves the particle, and stops it along every coordinate that would leave the bounds.
    fn advance(&mut self, problem: &SwarmProblem<'_, impl Fn(&[f64]) -> f64>) {
        for (index, speed) in self.velocity.iter_mut().enumerate() {
            let target = self.point[index] + *speed;
            let place = target.max(problem.lows[index]).min(problem.highs[index]);
            if place.total_cmp(&target).is_ne() {
                *speed = 0.0;
            }
            self.point[index] = place;
        }
        let cost = (problem.cost)(&self.point);
        if cost < self.best.cost {
            self.best.cost = cost;
            self.best.state.clone_from(&self.point);
        }
    }
}

/// Particle swarm optimization: particles fly about, each drawn to the best point it has found and to
/// the best any has found, which a particle hears of as soon as it is found. Needs no slope.
///
/// # Panics
/// When there are no particles, the bounds have different lengths ("lows and highs must have the same
/// length") or a low is above its high ("every low must be at most its high").
pub fn settled_swarm(
    problem: &SwarmProblem<'_, impl Fn(&[f64]) -> f64>,
    options: SwarmOptions,
    rng: &mut impl Rng,
) -> Swarm {
    assert_at_least(options.particle_count, 1, "particle count");
    problem.assert_usable();
    let mut particles: Vec<Particle> = (0..options.particle_count)
        .map(|_| problem.new_particle(rng))
        .collect();
    let mut best = particles[0].best.clone();
    let keep_better = |best: &mut RatedState<Vec<f64>>, particle: &Particle| {
        if particle.best.cost < best.cost {
            best.clone_from(&particle.best);
        }
    };
    for particle in &particles {
        keep_better(&mut best, particle);
    }
    for _ in 0..options.iteration_count {
        for particle in &mut particles {
            particle.steer((&best.state, &options), rng);
            particle.advance(problem);
            keep_better(&mut best, particle);
        }
    }
    Swarm { best, particles }
}
