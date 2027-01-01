import { getGreedySelection, getRequiredItem } from "hyway/core";
import { THINGS } from "./constants.ts";
import type { Packing } from "./Packing.ts";

const getSum = (things: readonly number[], kind: "weight" | "worth"): number =>
  things.reduce((sum, thing) => sum + getRequiredItem(THINGS, thing)[kind], 0);

/** What goes into a bag when the thing worth most for its weight is always taken next. */
export const getGreedyPacking = (room: number): Packing => {
  const things = getGreedySelection([...THINGS.keys()], {
    getCost: (thing) => {
      const { weight, worth } = getRequiredItem(THINGS, thing);
      return -worth / weight;
    },
    canAdd: (selection, thing) => getSum([...selection, thing], "weight") <= room,
  });
  return { things, worth: getSum(things, "worth") };
};
