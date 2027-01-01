import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSortedItems } from "../../data-structures/arrays/getSortedItems.js";
import type { Eigenpair } from "./Eigenpair.js";
import type { Matrix } from "./Matrix.js";

/** The cosine and sine of an angle. */
type Rotation = readonly [number, number];

/** More than enough: a matrix of hundreds of rows settles in about ten. */
const MAX_SWEEPS = 50;
/** A number this small beside the largest of the matrix counts as 0. */
const LEAST_SHARE = 1e-15;
/** How unequal two mirrored numbers may be, beside the largest of the matrix, for rounding's sake. */
const SYMMETRY_TOLERANCE = 1e-9;

const assertSymmetric = (matrix: Matrix, scale: number): void => {
  const isMirrored = (value: number, other: number | undefined): boolean =>
    Math.abs(value - (other ?? Infinity)) <= scale * SYMMETRY_TOLERANCE;
  const isSymmetric = matrix.every(
    (row, place) =>
      row.length === matrix.length &&
      row.every((value, column) => isMirrored(value, matrix[column]?.[place])),
  );
  if (!isSymmetric) throw new RangeError("the matrix must be symmetric");
};

const getTurnedPair = (one: number, other: number, [cos, sin]: Rotation): Rotation => [
  cos * one - sin * other,
  sin * one + cos * other,
];

/** Turns the numbers that two rows have in each column. */
const turnRows = (one: number[], other: number[], rotation: Rotation): void => {
  one.forEach((value, column) => {
    [one[column], other[column]] = getTurnedPair(value, getRequiredItem(other, column), rotation);
  });
};

/** The turn that takes `link`, the number two rows share, to 0. */
const getRotation = (link: number, one: number, other: number): Rotation => {
  const slope = (other - one) / (2 * link);
  const tangent = (slope >= 0 ? 1 : -1) / (Math.abs(slope) + Math.hypot(slope, 1));
  const cos = 1 / Math.hypot(tangent, 1);
  return [cos, tangent * cos];
};

/** Takes each number off the diagonal to 0 once. Gives whether any was still above `least`. */
const sweep = (rows: number[][], vectors: readonly number[][], least: number): boolean => {
  let hasTurned = false;
  for (const [first, one] of rows.entries()) {
    for (const [second, other] of rows.entries()) {
      const link = getRequiredItem(one, second);
      if (second <= first || Math.abs(link) <= least) continue;
      const rotation = getRotation(
        link,
        getRequiredItem(one, first),
        getRequiredItem(other, second),
      );
      turnRows(one, other, rotation);
      for (const row of rows) {
        const pair = [getRequiredItem(row, first), getRequiredItem(row, second)] as const;
        [row[first], row[second]] = getTurnedPair(...pair, rotation);
      }
      turnRows(getRequiredItem(vectors, first), getRequiredItem(vectors, second), rotation);
      hasTurned = true;
    }
  }
  return hasTurned;
};

/** The vector, or its opposite when its largest number is below 0. */
const getUprightVector = (vector: readonly number[]): number[] => {
  const largest = getHighestIndex(vector.map(Math.abs)) ?? 0;
  const sign = Math.sign(getRequiredItem(vector, largest));
  return vector.map((value) => value * sign);
};

/**
 * The eigenvalues of a symmetric matrix and the eigenvector of each, the highest value first. The
 * vectors stand at right angles. Found by Jacobi's method: turning two rows at a time.
 */
export const getSymmetricEigenpairs = (matrix: Matrix): Eigenpair[] => {
  const scale = matrix.flat().reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  assertSymmetric(matrix, scale);
  const rows = matrix.map((row) => [...row]);
  const vectors = matrix.map((row, place) => row.map((_, column) => (column === place ? 1 : 0)));
  let sweepCount = 0;
  while (sweepCount < MAX_SWEEPS && sweep(rows, vectors, scale * LEAST_SHARE)) sweepCount++;
  const pairs = vectors.map((vector, place) => ({
    value: getRequiredItem(getRequiredItem(rows, place), place),
    vector: getUprightVector(vector),
  }));
  return getSortedItems(pairs, ({ value }) => -value);
};
