import type { SatisfiabilityStep } from "./SatisfiabilityStep.js";

/** Whether clauses can hold together, and how that was found. */
export interface Satisfiability {
  /** Whether each statement holds, statement 1 first; null when the clauses cannot hold together. */
  readonly assignment: readonly boolean[] | null;
  readonly steps: readonly SatisfiabilityStep[];
}
