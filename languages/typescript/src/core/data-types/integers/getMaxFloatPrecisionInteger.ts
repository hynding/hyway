export const getMaxFloatPrecisionInteger = (...values: number[]): number => {
  return Math.max(
    ...values.map((value) => {
      const [, fractional] = value.toString().split(".");
      return fractional === undefined ? 0 : fractional.length;
    }),
  );
};
