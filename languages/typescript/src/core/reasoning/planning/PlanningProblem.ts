import type { PlanningAction } from "./PlanningAction.js";

/** What holds at first, what is to hold, and what can be done. Facts are alike when `===` says so. */
export interface PlanningProblem<Fact> {
  readonly start: readonly Fact[];
  readonly goal: readonly Fact[];
  readonly actions: readonly PlanningAction<Fact>[];
}
