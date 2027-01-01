import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getFirstLevel } from "./getFirstLevel.js";
import { getNextLevel } from "./getNextLevel.js";
import { getNumberedProblem } from "./getNumberedProblem.js";
import { isLevelAllowing } from "./isLevelAllowing.js";
import type { NumberedProblem } from "./NumberedProblem.js";
import type { PlanningLevel } from "./PlanningLevel.js";
import type { PlanningProblem } from "./PlanningProblem.js";

/** The levels of a planning graph, and the goals that were found out of reach at each. */
interface PlanningGraph {
  readonly problem: NumberedProblem;
  readonly levels: PlanningLevel[];
  readonly failures: Set<string>[];
}

const isAlike = (level: PlanningLevel, other: PlanningLevel): boolean =>
  // Facts are only ever gained from level to level, and clashes only ever lost.
  level.canHold.every((canHold, fact) => canHold === other.canHold[fact]) &&
  level.factClashes.every(({ size }, fact) => size === other.factClashes[fact]?.size);

/** Steps that bring all facts about by a level, each a list of actions, or null. */
const getStepsTo = (
  graph: PlanningGraph,
  index: number,
  facts: readonly number[],
): number[][] | null => {
  if (index === 0) return [];
  const failures = getRequiredItem(graph.failures, index);
  const key = facts.join();
  if (failures.has(key)) return null;
  const steps = getStepsWith(graph, index, { facts, chosen: [] });
  if (steps === null) failures.add(key);
  return steps;
};

/** A step that is being put together: the facts it is still to bring about, and its actions so far. */
interface OpenStep {
  readonly facts: readonly number[];
  readonly chosen: readonly number[];
}

const getStepsWith = (
  graph: PlanningGraph,
  index: number,
  { facts, chosen }: OpenStep,
): number[][] | null => {
  const { actions } = graph.problem;
  const [fact, ...others] = facts;
  if (fact === undefined) {
    const needed = new Set(chosen.flatMap((action) => getRequiredItem(actions, action).conditions));
    const sorted = [...needed].sort((number, other) => number - other);
    const steps = getStepsTo(graph, index - 1, sorted);
    return steps && [...steps, [...chosen]];
  }
  if (chosen.some((action) => getRequiredItem(actions, action).additions.includes(fact))) {
    return getStepsWith(graph, index, { facts: others, chosen });
  }
  const { makers, actionClashes } = getRequiredItem(graph.levels, index);
  for (const action of getRequiredItem(makers, fact)) {
    const clashes = getRequiredItem(actionClashes, action);
    if (chosen.some((other) => clashes.has(other))) continue;
    const steps = getStepsWith(graph, index, { facts: others, chosen: [...chosen, action] });
    if (steps !== null) return steps;
  }
  return null;
};

/** The steps with the indices the actions were given by, without those that only keep a fact. */
const getGivenSteps = (steps: readonly (readonly number[])[], factCount: number): number[][] =>
  steps.map((step) =>
    step
      .filter((action) => action >= factCount)
      .map((action) => action - factCount)
      .sort((action, other) => action - other),
  );

const addLevel = ({ levels, failures }: PlanningGraph, level: PlanningLevel): void => {
  levels.push(level);
  failures.push(new Set());
};

/** Steps to the goal when `level` comes over and over from here on, or null when it has no way. */
const getLongSteps = (graph: PlanningGraph, level: PlanningLevel): number[][] | null => {
  const { goal } = graph.problem;
  if (!isLevelAllowing(level, goal)) return null;
  const failures = getRequiredItem(graph.failures, graph.failures.length - 1);
  for (let index = graph.levels.length; ; index++) {
    const failureCount = failures.size;
    addLevel(graph, level);
    const steps = getStepsTo(graph, index, goal);
    // A longer plan helps only as long as it finds more goals out of reach.
    if (steps !== null || failures.size === failureCount) return steps;
  }
};

/** The fewest steps to the goal. Adds levels to the graph until two are alike, as all others are. */
const getFewestSteps = (graph: PlanningGraph): number[][] | null => {
  const { goal } = graph.problem;
  let level = getFirstLevel(graph.problem);
  for (let index = 0; ; index++) {
    addLevel(graph, level);
    const steps = isLevelAllowing(level, goal) ? getStepsTo(graph, index, goal) : null;
    if (steps !== null) return steps;
    const next = getNextLevel(graph.problem, level);
    if (isAlike(level, next)) return getLongSteps(graph, next);
    level = next;
  }
};

/**
 * The fewest steps from the start to the goal, or null when there is no way (Graphplan). A step is the
 * indices of the actions to do in it, in any order, since none of them undoes what another needs or
 * brings about. Builds a graph of what may hold after each step, then looks back through it from the
 * goal.
 */
export const getParallelPlan = <Fact>(given: PlanningProblem<Fact>): number[][] | null => {
  const problem = getNumberedProblem(given);
  const steps = getFewestSteps({ problem, levels: [], failures: [] });
  return steps && getGivenSteps(steps, problem.factCount);
};
