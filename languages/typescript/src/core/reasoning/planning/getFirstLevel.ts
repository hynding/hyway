import { getClashes } from "./getClashes.js";
import type { NumberedProblem } from "./NumberedProblem.js";
import type { PlanningLevel } from "./PlanningLevel.js";

/** What holds before the first step. */
export const getFirstLevel = ({ start, factCount }: NumberedProblem): PlanningLevel => {
  const canHold = Array.from({ length: factCount }, (_, fact) => start.includes(fact));
  const factClashes = getClashes(
    factCount,
    (fact, other) => canHold[fact] !== true || canHold[other] !== true,
  );
  return { makers: [], actionClashes: [], canHold, factClashes };
};
