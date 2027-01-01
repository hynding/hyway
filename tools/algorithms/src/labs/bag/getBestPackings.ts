import { type DivisionRules, getMemoizedSolution, getRequiredItem } from "hyway/core";
import { THINGS } from "./constants.ts";
import type { Packing } from "./Packing.ts";

/** A smaller problem: the best to take of the first `count` things into a bag with `room` left. */
interface BagProblem {
  readonly count: number;
  readonly room: number;
}

/** A problem that came up, and its solution. */
interface SolvedBag extends BagProblem {
  readonly packing: Packing;
}

const NOTHING: Packing = { things: [], worth: 0 };

/** Every problem that came up on the way to the best packing, in the order solved, that one last. */
export const getBestPackings = (room: number): SolvedBag[] => {
  const solved: SolvedBag[] = [];
  const rules: DivisionRules<BagProblem, Packing> = {
    // Without the last thing, and, where it fits, with the room that it leaves.
    getParts: ({ count, room: left }) => {
      if (count === 0) return [];
      const { weight } = getRequiredItem(THINGS, count - 1);
      const without = { count: count - 1, room: left };
      return weight > left ? [without] : [without, { count: count - 1, room: left - weight }];
    },
    getSolution: ({ count, room: left }, [without = NOTHING, rest]) => {
      const thing = count - 1;
      const added = rest === undefined ? 0 : rest.worth + getRequiredItem(THINGS, thing).worth;
      const packing =
        rest !== undefined && added > without.worth
          ? { things: [...rest.things, thing], worth: added }
          : without;
      solved.push({ count, room: left, packing });
      return packing;
    },
  };
  getMemoizedSolution({ count: THINGS.length, room }, rules, (bag) => `${bag.count} ${bag.room}`);
  return solved;
};
