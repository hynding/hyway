import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "./getDotProduct.js";
import type { Matrix } from "./Matrix.js";

/**
 * The matrix with nothing above its diagonal that makes `matrix` when it is multiplied by its own
 * transposed matrix: a square root of a kind. Row by row, each up to its diagonal. Null unless the
 * matrix is symmetric, which is not checked, and positive definite, as covariances are.
 */
export const getCholeskyFactor = (matrix: Matrix): number[][] | null => {
  const rows: number[][] = [];
  for (const [place, given] of matrix.entries()) {
    const row: number[] = [];
    for (const [column, other] of rows.entries()) {
      const known = getDotProduct(row, other.slice(0, column));
      row.push((getRequiredItem(given, column) - known) / getRequiredItem(other, column));
    }
    const square = getRequiredItem(given, place) - getDotProduct(row, row);
    if (!(square > 0)) return null;
    rows.push([...row, Math.sqrt(square)]);
  }
  return rows;
};
