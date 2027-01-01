import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Matrix } from "./Matrix.js";

/** The matrix with its rows as columns. */
export const getTransposedMatrix = (matrix: Matrix): number[][] =>
  (matrix[0] ?? []).map((_, column) => matrix.map((row) => getRequiredItem(row, column)));
