import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSquaredDistance } from "../../math/geometry/getSquaredDistance.js";
import { getMatrixProduct } from "../../math/linear-algebra/getMatrixProduct.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import type { Matrix } from "../../math/linear-algebra/Matrix.js";
import { getFeatureCount } from "../getFeatureCount.js";
import type { NonnegativeFactors } from "./NonnegativeFactors.js";
import type { NonnegativeFactorsOptions } from "./NonnegativeFactorsOptions.js";

const DEFAULT_ROUND_COUNT = 200;
/** Keeps a number of a factor from dividing by 0. */
const LEAST_NUMBER = 1e-12;

const getRandomMatrix = (rowCount: number, columnCount: number, random: () => number): Matrix =>
  Array.from({ length: rowCount }, () => Array.from({ length: columnCount }, random));

/** The factor put right: each number times how much too low its part of the product is. */
const getNextFactor = (factor: Matrix, wanted: Matrix, made: Matrix): number[][] =>
  factor.map((row, place) => {
    const wantedRow = getRequiredItem(wanted, place);
    const madeRow = getRequiredItem(made, place);
    return row.map(
      (value, column) =>
        (value * getRequiredItem(wantedRow, column)) /
        (getRequiredItem(madeRow, column) + LEAST_NUMBER),
    );
  });

/**
 * Non-negative matrix factorization: takes the rows of a matrix apart into a few parts that only add
 * up, by multiplicative updates from random factors. Rows are often pictures, or counts of words.
 */
export const getNonnegativeFactors = (
  matrix: Matrix,
  { partCount, roundCount = DEFAULT_ROUND_COUNT }: NonnegativeFactorsOptions,
  random: () => number = Math.random,
): NonnegativeFactors => {
  const columnCount = getFeatureCount(matrix);
  if (matrix.some((row) => row.some((value) => !(value >= 0)))) {
    throw new RangeError("the matrix must have no number below 0");
  }
  assertWholeNumber(partCount, 1, "part count");
  assertWholeNumber(roundCount, 0, "round count");
  let weights = getRandomMatrix(matrix.length, partCount, random);
  let parts = getRandomMatrix(partCount, columnCount, random);
  for (let round = 0; round < roundCount; round++) {
    const turnedWeights = getTransposedMatrix(weights);
    const weightProducts = getMatrixProduct(turnedWeights, weights);
    parts = getNextFactor(
      parts,
      getMatrixProduct(turnedWeights, matrix),
      getMatrixProduct(weightProducts, parts),
    );
    const turnedParts = getTransposedMatrix(parts);
    const partProducts = getMatrixProduct(parts, turnedParts);
    weights = getNextFactor(
      weights,
      getMatrixProduct(matrix, turnedParts),
      getMatrixProduct(weights, partProducts),
    );
  }
  const product = getMatrixProduct(weights, parts);
  const cost = product.reduce(
    (sum, row, place) => sum + getSquaredDistance(row, getRequiredItem(matrix, place)),
    0,
  );
  return { weights, parts, cost };
};
