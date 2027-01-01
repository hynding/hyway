import { getMean } from "./getMean.js";

/** How far each value is from the mean of them all. */
export const getCentredValues = (values: readonly number[]): number[] => {
  const mean = getMean(values);
  return values.map((value) => value - mean);
};
