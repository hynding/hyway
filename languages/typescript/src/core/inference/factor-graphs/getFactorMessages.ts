import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { Factor } from "./Factor.js";
import { getPossibleShares } from "./getPossibleShares.js";

/** The state of each variable in one combination, as the digits of its number. */
const getCombinationStates = (combination: number, stateCounts: readonly number[]): number[] => {
  let rest = combination;
  return stateCounts
    .toReversed()
    .map((stateCount) => {
      const state = rest % stateCount;
      rest = Math.floor(rest / stateCount);
      return state;
    })
    .reverse();
};

/**
 * What a factor says about each of its variables (a chance per state), when `incoming` is what all
 * others say about them.
 */
export const getFactorMessages = (
  { weights }: Factor,
  incoming: readonly (readonly number[])[],
): number[][] => {
  const totals = incoming.map((message) => message.map(() => 0));
  const stateCounts = incoming.map((message) => message.length);
  weights.forEach((weight, combination) => {
    const states = getCombinationStates(combination, stateCounts);
    const chances = incoming.map((message, place) =>
      getRequiredItem(message, getRequiredItem(states, place)),
    );
    totals.forEach((total, target) => {
      // A variable is told nothing of what it said itself.
      const product = chances.reduce(
        (known, chance, place) => (place === target ? known : known * chance),
        weight,
      );
      const state = getRequiredItem(states, target);
      total[state] = getRequiredItem(total, state) + product;
    });
  });
  return totals.map(getPossibleShares);
};
