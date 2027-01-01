import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** One bell of a mixture. */
export interface GaussianPart {
  /** The share of all samples that come from it. */
  readonly share: number;
  /** Its middle. */
  readonly mean: readonly number[];
  /** How its features vary, and vary together. */
  readonly covariance: Matrix;
}
