import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getClashes } from "./getClashes.js";
import type { NumberedProblem } from "./NumberedProblem.js";
import type { PlanningAction } from "./PlanningAction.js";
import type { PlanningProblem } from "./PlanningProblem.js";

const isUndoing = (action: PlanningAction<number>, other: PlanningAction<number>): boolean =>
  action.removals.some((fact) => other.conditions.includes(fact) || other.additions.includes(fact));

/** Numbers the facts of a problem in the order they are met, and puts the actions that keep them first. */
export const getNumberedProblem = <Fact>(problem: PlanningProblem<Fact>): NumberedProblem => {
  const numbers = new Map<Fact, number>();
  const getNumbers = (facts: readonly Fact[]): number[] => {
    const found = new Set<number>();
    for (const fact of facts) {
      const number = numbers.get(fact) ?? numbers.size;
      numbers.set(fact, number);
      found.add(number);
    }
    return [...found].sort((number, other) => number - other);
  };
  const start = getNumbers(problem.start);
  const goal = getNumbers(problem.goal);
  const given = problem.actions.map((action): PlanningAction<number> => {
    const conditions = getNumbers(action.conditions);
    const additions = getNumbers(action.additions);
    // What an action both removes and adds holds after it.
    const removals = getNumbers(action.removals).filter((fact) => !additions.includes(fact));
    return { conditions, additions, removals };
  });
  const factCount = numbers.size;
  const keepers = Array.from({ length: factCount }, (_, fact): PlanningAction<number> => ({
    conditions: [fact],
    additions: [fact],
    removals: [],
  }));
  const actions = [...keepers, ...given];
  const rivals = getClashes(actions.length, (index, otherIndex) => {
    const action = getRequiredItem(actions, index);
    const other = getRequiredItem(actions, otherIndex);
    return isUndoing(action, other) || isUndoing(other, action);
  });
  return { start, goal, actions, factCount, rivals };
};
