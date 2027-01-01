use crate::optimization::RatedState;

/// One of a swarm's particles.
#[derive(Clone, Debug, PartialEq)]
pub struct Particle {
    /// Where it is.
    pub point: Vec<f64>,
    /// The last move it made.
    pub velocity: Vec<f64>,
    /// The best point it has found itself.
    pub best: RatedState<Vec<f64>>,
}
