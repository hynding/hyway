import { getMaxFloatPrecisionInteger } from "../integers/getMaxFloatPrecisionInteger.js";

const DECIMAL_BASE = 10;

export const getProductFloat = (...values: number[]): number => {
  const maxPrecision = getMaxFloatPrecisionInteger(...values);
  const factor = Math.pow(DECIMAL_BASE, maxPrecision);
  return (
    values.reduce((sum, value) => sum * Math.round(value * factor), 1) /
    Math.pow(DECIMAL_BASE, maxPrecision * 2)
  );
};
