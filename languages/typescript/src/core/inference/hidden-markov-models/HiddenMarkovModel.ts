import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/**
 * Something that moves from state to state unseen, and shows a symbol at each (a hidden Markov
 * model). States and symbols are numbers from 0, and the chances in each row add up to 1.
 */
export interface HiddenMarkovModel {
  /** The chance to start in each state. */
  readonly start: readonly number[];
  /** A row per state: the chance to go on to each state from it. */
  readonly transitions: Matrix;
  /** A row per state: the chance to show each symbol in it. */
  readonly emissions: Matrix;
}
