const HUGE = 1e6;

/** A number as people write it, with `digits` after the point at most. */
export const getReadableNumber = (value: number, digits = 2): string => {
  if (!Number.isFinite(value)) return "beyond counting";
  if (Math.abs(value) >= HUGE) return value.toExponential(1);
  const text = value.toLocaleString("en", { maximumFractionDigits: digits });
  return text === "-0" ? "0" : text;
};
