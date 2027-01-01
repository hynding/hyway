import { SLOPE_REACH } from "./constants.ts";

/** The slope of a cost at a point, from what it costs a little to either side. */
export const getSlope = (
  getCost: (point: readonly number[]) => number,
  point: readonly number[],
): number[] =>
  point.map((value, feature) => {
    const above = getCost(point.with(feature, value + SLOPE_REACH));
    const below = getCost(point.with(feature, value - SLOPE_REACH));
    return (above - below) / (2 * SLOPE_REACH);
  });
