import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** What is known of a state. */
export interface KalmanEstimate {
  readonly mean: readonly number[];
  /** How far off the mean may be. */
  readonly covariance: Matrix;
}
