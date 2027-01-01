import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { SettledState } from "./SettledState.js";

const MAX_ROUNDS = 1000;
/** A change that counts as none. */
const TOLERANCE = 1e-9;

/** Works values out of themselves over and over, from 0, until they stay the same. */
export const getSettledValues = (
  count: number,
  getNext: (values: readonly number[]) => number[],
): SettledState => {
  let values: readonly number[] = Array<number>(count).fill(0);
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const next = getNext(values);
    const before = values;
    values = next;
    if (
      next.every((value, index) => Math.abs(value - getRequiredItem(before, index)) <= TOLERANCE)
    ) {
      return { values, isSettled: true };
    }
  }
  return { values, isSettled: false };
};
