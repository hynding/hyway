import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getClashes } from "./getClashes.js";
import { isLevelAllowing } from "./isLevelAllowing.js";
import type { NumberedProblem } from "./NumberedProblem.js";
import type { PlanningLevel } from "./PlanningLevel.js";

/** What may hold one step after a level. */
export const getNextLevel = (problem: NumberedProblem, level: PlanningLevel): PlanningLevel => {
  const { actions, factCount, rivals } = problem;
  const canBeDone = actions.map(({ conditions }) => isLevelAllowing(level, conditions));
  const actionClashes = getClashes(actions.length, (action, other) => {
    if (canBeDone[action] !== true || canBeDone[other] !== true) return false;
    if (getRequiredItem(rivals, action).has(other)) return true;
    const { conditions } = getRequiredItem(actions, action);
    return !isLevelAllowing(level, [...conditions, ...getRequiredItem(actions, other).conditions]);
  });
  const makers = Array.from({ length: factCount }, (): number[] => []);
  actions.forEach(({ additions }, action) => {
    if (canBeDone[action] !== true) return;
    for (const fact of additions) getRequiredItem(makers, fact).push(action);
  });
  const factClashes = getClashes(factCount, (fact, other) => {
    const otherMakers = getRequiredItem(makers, other);
    return getRequiredItem(makers, fact).every((action) =>
      otherMakers.every((rival) => getRequiredItem(actionClashes, action).has(rival)),
    );
  });
  return { makers, actionClashes, canHold: makers.map(({ length }) => length > 0), factClashes };
};
