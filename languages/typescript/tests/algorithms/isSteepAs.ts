import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";

const STEP = 1e-5;
const NEARNESS = 1e-6;

/** Whether a gradient is what the cost changes by when one number of the point changes a little. */
export const isSteepAs = (
  gradient: readonly number[],
  getCost: (point: readonly number[]) => number,
  point: readonly number[],
): boolean =>
  gradient.length === point.length &&
  gradient.every((slope, index) => {
    const getMoved = (change: number): number[] =>
      point.with(index, getRequiredItem(point, index) + change);
    const measured = (getCost(getMoved(STEP)) - getCost(getMoved(-STEP))) / (2 * STEP);
    return Math.abs(measured - slope) < NEARNESS;
  });
