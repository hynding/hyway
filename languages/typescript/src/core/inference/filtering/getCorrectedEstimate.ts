import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getLinearSolution } from "../../math/linear-algebra/getLinearSolution.js";
import { getMatrixProduct } from "../../math/linear-algebra/getMatrixProduct.js";
import { getMatrixSum } from "../../math/linear-algebra/getMatrixSum.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import type { KalmanEstimate } from "./KalmanEstimate.js";
import type { KalmanModel } from "./KalmanModel.js";

/** What is known of a state once it is measured (the Kalman filter's second half). */
export const getCorrectedEstimate = (
  { measurement, measurementNoise }: KalmanModel,
  { mean, covariance }: KalmanEstimate,
  measured: readonly number[],
): KalmanEstimate => {
  // How the state and its measurement vary together: a row per number of the state.
  const shared = getMatrixProduct(covariance, getTransposedMatrix(measurement));
  const spread = getMatrixSum(getMatrixProduct(measurement, shared), measurementNoise);
  // How far to go from the prediction towards the measurement.
  const gain = shared.map((row) => {
    const solution = getLinearSolution(spread, row);
    if (solution === null) throw new RangeError("a measurement must have noise");
    return solution;
  });
  const surprise = measurement.map((row, place) => {
    return getRequiredItem(measured, place) - getDotProduct(row, mean);
  });
  const removed = getMatrixProduct(gain, getTransposedMatrix(shared));
  return {
    mean: mean.map((value, place) => value + getDotProduct(getRequiredItem(gain, place), surprise)),
    covariance: getMatrixSum(
      covariance,
      removed.map((row) => row.map((value) => -value)),
    ),
  };
};
