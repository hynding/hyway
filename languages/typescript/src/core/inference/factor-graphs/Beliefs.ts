import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** How likely the states of variables are. */
export interface Beliefs {
  /** A row per variable: the chance of each of its states. */
  readonly probabilities: Matrix;
  /** Whether another round would change nothing. */
  readonly isSettled: boolean;
}
