import type { Factor } from "./Factor.js";

/** Variables, and what is known about which of their states go together. */
export interface FactorGraph {
  /** How many states each variable has. */
  readonly stateCounts: readonly number[];
  readonly factors: readonly Factor[];
}
