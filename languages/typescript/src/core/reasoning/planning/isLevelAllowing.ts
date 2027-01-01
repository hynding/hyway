import type { PlanningLevel } from "./PlanningLevel.js";

/** Whether the facts may all hold together at a level, as far as it tells. */
export const isLevelAllowing = (
  { canHold, factClashes }: PlanningLevel,
  facts: readonly number[],
): boolean =>
  facts.every(
    (fact) =>
      canHold[fact] === true && !facts.some((other) => factClashes[fact]?.has(other) === true),
  );
