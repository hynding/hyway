import type { RatedState } from "../RatedState.js";
import type { Particle } from "./Particle.js";

/** Particles looking for the cheapest point together. */
export interface Swarm {
  /** The best point any of them has found. */
  readonly best: RatedState<readonly number[]>;
  readonly particles: readonly Particle[];
}
