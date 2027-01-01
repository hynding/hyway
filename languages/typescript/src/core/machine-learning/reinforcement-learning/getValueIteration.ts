import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { DecisionOutcome } from "./DecisionOutcome.js";
import type { DecisionProcess } from "./DecisionProcess.js";
import type { ValueIterationOptions } from "./ValueIterationOptions.js";

const DEFAULT_OPTIONS: Required<ValueIterationOptions> = {
  discount: 0.9,
  maxRounds: 1000,
  tolerance: 1e-6,
};

/** Every outcome of every action in every state, asked for once. */
const getOutcomeTable = ({
  stateCount,
  actionCount,
  getOutcomes,
}: DecisionProcess): (readonly DecisionOutcome[])[][] =>
  Array.from({ length: stateCount }, (_row, state) =>
    Array.from({ length: actionCount }, (_outcomes, action) => getOutcomes(state, action)),
  );

/**
 * What each action is worth in each state when the best ones follow it: a row per state, a number
 * per action. Value iteration: works it out from the rules of the world, without trying anything.
 */
export const getValueIteration = (
  process: DecisionProcess,
  options: ValueIterationOptions = {},
): number[][] => {
  const { discount, maxRounds, tolerance } = { ...DEFAULT_OPTIONS, ...options };
  assertBetween(discount, [0, 1], "discount");
  assertWholeNumber(maxRounds, 0, "max rounds");
  const table = getOutcomeTable(process);
  let values = table.map(() => 0);
  const getWorth = (outcomes: readonly DecisionOutcome[]): number =>
    outcomes.reduce((sum, { probability, state, reward, isDone }) => {
      const later = isDone ? 0 : discount * getRequiredItem(values, state);
      return sum + probability * (reward + later);
    }, 0);
  let actionValues = table.map((row) => row.map(() => 0));
  let change = Infinity;
  for (let round = 0; round < maxRounds && change > tolerance; round++) {
    actionValues = table.map((row) => row.map(getWorth));
    const next = actionValues.map((row) => Math.max(...row));
    change = Math.max(...next.map((value, state) => Math.abs(value - (values[state] ?? 0))));
    values = next;
  }
  return actionValues;
};
