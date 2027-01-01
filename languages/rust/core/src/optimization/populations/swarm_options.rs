/// How a particle swarm moves.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SwarmOptions {
    /// Default 30.
    pub particle_count: usize,
    /// Moves each particle makes. Default 100.
    pub iteration_count: usize,
    /// How much of its last move a particle keeps. Default 0.7.
    pub inertia: f64,
    /// How strongly a particle is drawn to the best point it has found itself. Default 1.5.
    pub own_pull: f64,
    /// How strongly a particle is drawn to the best point any has found. Default 1.5.
    pub swarm_pull: f64,
}

impl Default for SwarmOptions {
    fn default() -> Self {
        Self {
            particle_count: 30,
            iteration_count: 100,
            inertia: 0.7,
            own_pull: 1.5,
            swarm_pull: 1.5,
        }
    }
}
