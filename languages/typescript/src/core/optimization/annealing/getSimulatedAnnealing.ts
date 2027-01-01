import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { RatedState } from "../RatedState.js";
import type { AnnealingOptions } from "./AnnealingOptions.js";
import type { AnnealingProblem } from "./AnnealingProblem.js";

const DEFAULT_OPTIONS: Required<AnnealingOptions> = {
  startTemperature: 1,
  coolingRate: 0.995,
  stepCount: 1000,
};

/** Whether a step that costs `rise` more is taken; one that costs no more always is, and draws nothing. */
const isStepTaken = (rise: number, temperature: number, random: () => number): boolean =>
  rise <= 0 || (temperature > 0 && random() < Math.exp(-rise / temperature));

/**
 * Simulated annealing: tries a neighbour at each step and takes it when it is better, or by a chance
 * that shrinks with the rise in cost and as the temperature falls, so that it can climb out of a
 * valley early on. Gives the best state it came to.
 */
export const getSimulatedAnnealing = <State>(
  { start, getNeighbour, getCost }: AnnealingProblem<State>,
  options: AnnealingOptions = {},
  random: () => number = Math.random,
): RatedState<State> => {
  const { startTemperature, coolingRate, stepCount } = { ...DEFAULT_OPTIONS, ...options };
  assertBetween(startTemperature, [0, Infinity], "start temperature");
  assertBetween(coolingRate, [0, 1], "cooling rate");
  assertWholeNumber(stepCount, 0, "step count");
  let current: RatedState<State> = { state: start, cost: getCost(start) };
  let best = current;
  let temperature = startTemperature;
  for (let step = 0; step < stepCount; step++) {
    const state = getNeighbour(current.state, random);
    const cost = getCost(state);
    if (isStepTaken(cost - current.cost, temperature, random)) current = { state, cost };
    if (current.cost < best.cost) best = current;
    temperature *= coolingRate;
  }
  return best;
};
