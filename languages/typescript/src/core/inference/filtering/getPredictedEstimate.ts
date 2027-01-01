import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getMatrixProduct } from "../../math/linear-algebra/getMatrixProduct.js";
import { getMatrixSum } from "../../math/linear-algebra/getMatrixSum.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import type { KalmanEstimate } from "./KalmanEstimate.js";
import type { KalmanModel } from "./KalmanModel.js";

/** What is known of the next state before it is measured (the Kalman filter's first half). */
export const getPredictedEstimate = (
  { transition, transitionNoise }: KalmanModel,
  { mean, covariance }: KalmanEstimate,
): KalmanEstimate => {
  const spread = getMatrixProduct(
    getMatrixProduct(transition, covariance),
    getTransposedMatrix(transition),
  );
  return {
    mean: transition.map((row) => getDotProduct(row, mean)),
    covariance: getMatrixSum(spread, transitionNoise),
  };
};
