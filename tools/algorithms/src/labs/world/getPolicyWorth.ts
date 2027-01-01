import { type DecisionProcess, getRequiredItem } from "hyway/core";
import { DISCOUNT, JUDGING_ROUNDS } from "./constants.ts";

/** What acting by `chances` is worth from the start on average, worked out from the world's rules. */
export const getPolicyWorth = (
  { stateCount, start, getOutcomes }: DecisionProcess,
  chances: readonly (readonly number[])[],
): number => {
  let worths: readonly number[] = new Array<number>(stateCount).fill(0);
  const getActionWorth = (state: number, action: number): number =>
    getOutcomes(state, action).reduce(
      (sum, { probability, state: next, reward, isDone }) =>
        sum + probability * (reward + (isDone ? 0 : DISCOUNT * getRequiredItem(worths, next))),
      0,
    );
  for (let round = 0; round < JUDGING_ROUNDS; round++) {
    worths = chances.map((row, state) =>
      row.reduce(
        (sum, chance, action) =>
          chance === 0 ? sum : sum + chance * getActionWorth(state, action),
        0,
      ),
    );
  }
  return getRequiredItem(worths, start);
};
