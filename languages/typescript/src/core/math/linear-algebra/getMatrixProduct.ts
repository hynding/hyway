import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Matrix } from "./Matrix.js";

/** The product of two matrices: a row per row of the first, a column per column of the second. */
export const getMatrixProduct = (matrix: Matrix, otherMatrix: Matrix): number[][] => {
  if (matrix.some((row) => row.length !== otherMatrix.length)) {
    throw new RangeError("the first matrix must have as many columns as the second has rows");
  }
  const columnCount = otherMatrix[0]?.length ?? 0;
  return matrix.map((row) => {
    const product = Array.from({ length: columnCount }, () => 0);
    // Goes along the second matrix's rows, which lie together in memory.
    row.forEach((factor, place) => {
      getRequiredItem(otherMatrix, place).forEach((value, column) => {
        product[column] = (product[column] ?? 0) + factor * value;
      });
    });
    return product;
  });
};
