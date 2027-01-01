import { getCorrectedEstimate } from "./getCorrectedEstimate.js";
import { getPredictedEstimate } from "./getPredictedEstimate.js";
import type { KalmanEstimate } from "./KalmanEstimate.js";
import type { KalmanModel } from "./KalmanModel.js";

/**
 * The Kalman filter: what is known of each state from the measurements up to it, when `start` is
 * known of the state before the first. Null for a time without a measurement.
 */
export const getFilteredEstimates = (
  model: KalmanModel,
  start: KalmanEstimate,
  measurements: readonly (readonly number[] | null)[],
): KalmanEstimate[] => {
  let estimate = start;
  return measurements.map((measured) => {
    const predicted = getPredictedEstimate(model, estimate);
    estimate = measured === null ? predicted : getCorrectedEstimate(model, predicted, measured);
    return estimate;
  });
};
