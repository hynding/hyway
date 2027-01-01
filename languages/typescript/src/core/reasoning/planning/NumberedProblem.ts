import type { PlanningProblem } from "./PlanningProblem.js";

/** A problem whose facts are numbers from 0, and whose first actions each keep one fact. */
export interface NumberedProblem extends PlanningProblem<number> {
  readonly factCount: number;
  /** For each action, those that undo what it needs or brings about, or the other way round. */
  readonly rivals: readonly ReadonlySet<number>[];
}
