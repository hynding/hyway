/** How a particle swarm moves. Every option is optional. */
export interface SwarmOptions {
  /** Default 30. */
  readonly particleCount?: number;
  /** Moves each particle makes. Default 100. */
  readonly iterationCount?: number;
  /** How much of its last move a particle keeps. Default 0.7. */
  readonly inertia?: number;
  /** How strongly a particle is drawn to the best point it has found itself. Default 1.5. */
  readonly ownPull?: number;
  /** How strongly a particle is drawn to the best point any has found. Default 1.5. */
  readonly swarmPull?: number;
}
