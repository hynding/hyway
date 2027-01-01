import assert from "assert";
import { Then } from "@cucumber/cucumber";
import { getHighestIndex } from "@/core/data-structures/arrays/getHighestIndex";
import { getNearestIndex } from "@/core/math/geometry/getNearestIndex";
import { getCholeskyFactor } from "@/core/math/linear-algebra/getCholeskyFactor";
import { getDotProduct } from "@/core/math/linear-algebra/getDotProduct";
import { getLinearSolution } from "@/core/math/linear-algebra/getLinearSolution";
import { getMatrixProduct } from "@/core/math/linear-algebra/getMatrixProduct";
import { getMatrixSum } from "@/core/math/linear-algebra/getMatrixSum";
import { getSymmetricEigenpairs } from "@/core/math/linear-algebra/getSymmetricEigenpairs";
import { getTransposedMatrix } from "@/core/math/linear-algebra/getTransposedMatrix";
import { getRandomNormal } from "@/core/math/random/getRandomNormal";
import { getCentredValues } from "@/core/math/statistics/getCentredValues";
import { getLogSum } from "@/core/math/statistics/getLogSum";
import { getShares } from "@/core/math/statistics/getShares";
import { getSoftmax } from "@/core/math/statistics/getSoftmax";
import { getVariance } from "@/core/math/statistics/getVariance";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, getRoundedText, getRowsText, parseRows } from "./parsing";

const parseMatrix = (text: string): number[][] => parseRows(text, ";");
const getMatrixText = (matrix: readonly (readonly number[])[]): string => getRowsText(matrix, ";");

/** What a step works out from two texts, by its canonical name. */
const PRODUCTS: Readonly<Record<string, (first: string, second: string) => string>> = {
  "dot product": (first, second) =>
    getRoundedText(getDotProduct(parseNumbers(first), parseNumbers(second))),
  "matrix product": (first, second) =>
    getMatrixText(getMatrixProduct(parseMatrix(first), parseMatrix(second))),
  "matrix sum": (first, second) =>
    getMatrixText(getMatrixSum(parseMatrix(first), parseMatrix(second))),
};

const getProduct = (kind: string, first: string, second: string): string => {
  const getKind = PRODUCTS[kind];
  if (getKind === undefined) throw new Error(`unknown product "${kind}"`);
  return getKind(first, second);
};

const solve = (matrix: string, constants: string): string => {
  const solution = getLinearSolution(parseMatrix(matrix), parseNumbers(constants));
  return solution === null ? "none" : getNumbersText(solution);
};

Then(
  "the dot product of {string} and {string} should be {float}",
  function (this: LibraryWorld, first: string, second: string, expected: number) {
    assert.strictEqual(getProduct("dot product", first, second), String(expected));
  },
);

Then(
  /^the (matrix product|matrix sum) of "([^"]*)" and "([^"]*)" should be "([^"]*)"$/,
  function (this: LibraryWorld, kind: string, first: string, second: string, expected: string) {
    assert.strictEqual(getProduct(kind, first, second), expected);
  },
);

Then(
  /^the (dot product|matrix product|matrix sum) of "([^"]*)" and "([^"]*)" should fail with "([^"]*)"$/,
  function (this: LibraryWorld, kind: string, first: string, second: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getProduct(kind, first, second)),
      message,
    );
  },
);

Then(
  "the transposed matrix of {string} should be {string}",
  function (this: LibraryWorld, matrix: string, expected: string) {
    assert.strictEqual(getMatrixText(getTransposedMatrix(parseMatrix(matrix))), expected);
  },
);

Then(
  "the linear solution of {string} for {string} should be {string}",
  function (this: LibraryWorld, matrix: string, constants: string, expected: string) {
    assert.strictEqual(solve(matrix, constants), expected);
  },
);

Then(
  "finding the linear solution of {string} for {string} should fail with {string}",
  function (this: LibraryWorld, matrix: string, constants: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => solve(matrix, constants)),
      message,
    );
  },
);

Then(
  "the softmax of {string} should be {string}",
  function (this: LibraryWorld, values: string, expected: string) {
    assert.strictEqual(getNumbersText(getSoftmax(parseNumbers(values))), expected);
  },
);

Then(
  "the variance of {string} should be {float}",
  function (this: LibraryWorld, values: string, expected: number) {
    assert.strictEqual(getRoundedText(getVariance(parseNumbers(values))), String(expected));
  },
);

Then(
  "the highest index of {string} should be {string}",
  function (this: LibraryWorld, values: string, expected: string) {
    assert.strictEqual(String(getHighestIndex(parseNumbers(values)) ?? "none"), expected);
  },
);

const getEigenpairsText = (matrix: string): string =>
  getSymmetricEigenpairs(parseMatrix(matrix))
    .map(({ value, vector }) => `${getRoundedText(value)}: ${getNumbersText(vector)}`)
    .join("; ");

Then(
  "the symmetric eigenpairs of {string} should be {string}",
  function (this: LibraryWorld, matrix: string, expected: string) {
    assert.strictEqual(getEigenpairsText(matrix), expected);
  },
);

Then(
  "finding the symmetric eigenpairs of {string} should fail with {string}",
  function (this: LibraryWorld, matrix: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getEigenpairsText(matrix)),
      message,
    );
  },
);

Then(
  "the centred values of {string} should be {string}",
  function (this: LibraryWorld, values: string, expected: string) {
    assert.strictEqual(getNumbersText(getCentredValues(parseNumbers(values))), expected);
  },
);

Then(
  "the nearest index to {string} of {string} should be {string}",
  function (this: LibraryWorld, point: string, points: string, expected: string) {
    const index = getNearestIndex(parseMatrix(points), parseNumbers(point));
    assert.strictEqual(String(index ?? "none"), expected);
  },
);

Then(
  "the Cholesky factor of {string} should be {string}",
  function (this: LibraryWorld, matrix: string, expected: string) {
    const factor = getCholeskyFactor(parseMatrix(matrix));
    assert.strictEqual(factor === null ? "none" : getMatrixText(factor), expected);
  },
);

Then(
  "the shares of {string} should be {string}",
  function (this: LibraryWorld, amounts: string, expected: string) {
    const shares = getShares(parseNumbers(amounts));
    assert.strictEqual(shares === null ? "none" : getNumbersText(shares), expected);
  },
);

Then(
  "the log sum of {string} should be {string}",
  function (this: LibraryWorld, logarithms: string, expected: string) {
    assert.strictEqual(getRoundedText(getLogSum(parseNumbers(logarithms))), expected);
  },
);

Then(
  "the random normal number around {float} with a deviation of {float} should be {float}",
  function (this: LibraryWorld, mean: number, deviation: number, expected: number) {
    const number = getRandomNormal(mean, deviation, this.machineLearning.random);
    assert.strictEqual(getRoundedText(number), String(expected));
  },
);
