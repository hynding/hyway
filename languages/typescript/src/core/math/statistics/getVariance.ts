import { getCentredValues } from "./getCentredValues.js";
import { getMean } from "./getMean.js";

/** The mean squared distance of the values from their mean (the variance of a whole population). */
export const getVariance = (values: readonly number[]): number =>
  getMean(getCentredValues(values).map((distance) => distance ** 2));
