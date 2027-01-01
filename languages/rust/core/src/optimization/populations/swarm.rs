use super::Particle;
use crate::optimization::RatedState;

/// Particles looking for the cheapest point together.
#[derive(Clone, Debug, PartialEq)]
pub struct Swarm {
    /// The best point any of them has found.
    pub best: RatedState<Vec<f64>>,
    /// Every particle, in the order they move.
    pub particles: Vec<Particle>,
}
