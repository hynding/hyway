import type { Clause } from "./Clause.js";

/** A clause that follows from two others. */
export interface RefutationStep {
  readonly clause: Clause;
  /** Where the two are: the given clauses come first, then the steps. */
  readonly parents: readonly [number, number];
}
