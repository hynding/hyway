import type { DecisionOutcome } from "./DecisionOutcome.js";

/**
 * A world to act in (a Markov decision process): states and actions are numbers from 0, and what an
 * action leads to depends on nothing but the state it is taken in.
 */
export interface DecisionProcess {
  readonly stateCount: number;
  readonly actionCount: number;
  /** The state each episode starts in. */
  readonly start: number;
  /** Every way the action may turn out in the state. */
  readonly getOutcomes: (state: number, action: number) => readonly DecisionOutcome[];
}
