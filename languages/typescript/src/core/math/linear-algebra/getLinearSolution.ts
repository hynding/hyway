import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "./getDotProduct.js";
import type { Matrix } from "./Matrix.js";

/** A pivot this small beside the largest number of the matrix counts as 0. */
const LEAST_PIVOT = 1e-12;

const assertSquare = (matrix: Matrix, constants: readonly number[]): void => {
  if (matrix.some((row) => row.length !== matrix.length) || constants.length !== matrix.length) {
    throw new RangeError("the matrix must have as many rows and columns as there are constants");
  }
};

/** The rows with `pivotRow` taken out of each, so often that its first unknown is gone. */
const getReducedRows = (rows: Matrix, pivotRow: readonly number[]): number[][] => {
  const [pivot = 1, ...rest] = pivotRow;
  return rows.map(([first = 0, ...row]) =>
    row.map((value, index) => value - (first / pivot) * getRequiredItem(rest, index)),
  );
};

/**
 * The numbers that `matrix` turns into `constants`: one equation per row, one unknown per column.
 * Null when they do not settle on one solution. Gaussian elimination with partial pivoting.
 */
export const getLinearSolution = (
  matrix: Matrix,
  constants: readonly number[],
): number[] | null => {
  assertSquare(matrix, constants);
  const scale = matrix.flat().reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  let rows: Matrix = matrix.map((row, index) => [...row, getRequiredItem(constants, index)]);
  const pivotRows: (readonly number[])[] = [];
  while (rows.length > 0) {
    const place = getHighestIndex(rows.map(([first = 0]) => Math.abs(first))) ?? 0;
    const pivotRow = getRequiredItem(rows, place);
    if (!(Math.abs(getRequiredItem(pivotRow, 0)) > scale * LEAST_PIVOT)) return null;
    pivotRows.push(pivotRow);
    rows = getReducedRows([...rows.slice(0, place), ...rows.slice(place + 1)], pivotRow);
  }
  // The last row has one unknown left; each one before it has one more.
  return pivotRows.reduceRight<number[]>((solution, [pivot = 1, ...rest]) => {
    const constant = getRequiredItem(rest, rest.length - 1);
    return [(constant - getDotProduct(rest.slice(0, -1), solution)) / pivot, ...solution];
  }, []);
};
