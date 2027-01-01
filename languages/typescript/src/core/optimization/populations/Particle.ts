import type { RatedState } from "../RatedState.js";

/** One of a swarm's particles. */
export interface Particle {
  readonly point: readonly number[];
  /** The last move it made. */
  readonly velocity: readonly number[];
  /** The best point it has found itself. */
  readonly best: RatedState<readonly number[]>;
}
