import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** What observations tell about the states behind them. */
export interface StateProbabilities {
  /** A row per observation: the chance of each state at its time. */
  readonly probabilities: Matrix;
  /** From each state to each: how many times it is expected to have gone that way. */
  readonly transitionCounts: Matrix;
  /** The logarithm of the chance that the model shows these observations. */
  readonly logLikelihood: number;
}
