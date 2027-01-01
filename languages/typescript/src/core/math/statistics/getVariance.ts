import { getMean } from "./getMean.js";

/** The mean squared distance of the values from their mean (the variance of a whole population). */
export const getVariance = (values: readonly number[]): number => {
  const mean = getMean(values);
  return getMean(values.map((value) => (value - mean) ** 2));
};
