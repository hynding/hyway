import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Matrix } from "./Matrix.js";

/** The sums of the numbers at each place of two matrices of one size. */
export const getMatrixSum = (matrix: Matrix, otherMatrix: Matrix): number[][] => {
  const isFitting = matrix.every((row, place) => row.length === otherMatrix[place]?.length);
  if (!isFitting || matrix.length !== otherMatrix.length) {
    throw new RangeError("matrices must have the same size");
  }
  return matrix.map((row, place) => {
    const otherRow = getRequiredItem(otherMatrix, place);
    return row.map((value, column) => value + getRequiredItem(otherRow, column));
  });
};
