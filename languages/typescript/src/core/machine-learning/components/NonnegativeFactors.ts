import type { Matrix } from "../../math/linear-algebra/Matrix.js";

/** Two matrices without a number below 0 whose product is nearly a third. */
export interface NonnegativeFactors {
  /** How much of each part is in each row of the matrix. */
  readonly weights: Matrix;
  /** What the rows are put together from. */
  readonly parts: Matrix;
  /** The squared difference between the product and the matrix, added up. */
  readonly cost: number;
}
