import type { SupportVectorMachine } from "./SupportVectorMachine.js";

/** Which side of the border the sample is on, and how far: above 0 on that of the first label. */
export const getSupportVectorScore = (
  { vectors, bias, getKernel }: SupportVectorMachine<unknown>,
  sample: readonly number[],
): number =>
  vectors.reduce((sum, vector) => sum + vector.weight * getKernel(vector.sample, sample), bias);
