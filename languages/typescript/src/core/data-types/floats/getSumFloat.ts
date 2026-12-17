import { getMaxFloatPrecisionInteger } from "../integers/getMaxFloatPrecisionInteger.js";

const DECIMAL_BASE = 10;

export const getSumFloat = (...values: number[]): number => {
  const maxPrecision = getMaxFloatPrecisionInteger(...values);
  const factor = Math.pow(DECIMAL_BASE, maxPrecision);
  return values.reduce((sum, value) => sum + value * factor, 0) / factor;
};
