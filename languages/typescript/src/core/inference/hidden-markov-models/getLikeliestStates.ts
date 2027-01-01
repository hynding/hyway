import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getSymbolChances } from "./getSymbolChances.js";
import type { HiddenMarkovModel } from "./HiddenMarkovModel.js";

/** The best way to each state: how likely it is, as a logarithm, and the state before. */
interface Arrival {
  readonly likelihood: number;
  readonly previous: number;
}

/**
 * The likeliest way through the states behind the observations, a state for each (the Viterbi
 * algorithm). Null when the model cannot show them. The lowest state wins a tie.
 */
export const getLikeliestStates = (
  model: HiddenMarkovModel,
  observations: readonly number[],
): number[] | null => {
  const steps = model.transitions.map((row) => row.map(Math.log));
  let likelihoods: readonly number[] = [];
  const arrivals = getSymbolChances(model, observations).map((chances, time) => {
    const before = likelihoods;
    const row = chances.map((chance, state): Arrival => {
      if (time === 0) {
        const start = Math.log(getRequiredItem(model.start, state));
        return { likelihood: start + Math.log(chance), previous: state };
      }
      const ways = before.map(
        (likelihood, from) => likelihood + getRequiredItem(getRequiredItem(steps, from), state),
      );
      const previous = getHighestIndex(ways) ?? 0;
      return { likelihood: getRequiredItem(ways, previous) + Math.log(chance), previous };
    });
    likelihoods = row.map(({ likelihood }) => likelihood);
    return row;
  });
  const last = getHighestIndex(likelihoods);
  if (last === null) return [];
  if (getRequiredItem(likelihoods, last) === -Infinity) return null;
  const states = [last];
  for (const row of arrivals.slice(1).reverse()) {
    states.push(getRequiredItem(row, getRequiredItem(states, states.length - 1)).previous);
  }
  return states.reverse();
};
