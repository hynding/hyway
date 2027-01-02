import type { HywayProblem } from "hyway/core";

/** What there is to say of a game's hyway files: what keeps it from working, and what is seldom meant. */
export interface Findings {
  readonly problems: readonly HywayProblem[];
  readonly warnings: readonly HywayProblem[];
}
