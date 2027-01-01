import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { MetropolisOptions } from "./MetropolisOptions.js";
import type { MetropolisProblem } from "./MetropolisProblem.js";
import type { MetropolisSamples } from "./MetropolisSamples.js";

const DEFAULT_OPTIONS: Required<MetropolisOptions> = {
  sampleCount: 1000,
  burnInCount: 100,
  stepsPerSample: 1,
};

/**
 * Markov chain Monte Carlo (the Metropolis algorithm): draws states by their weights alone, without
 * knowing what the weights add up to. Walks from state to state: always to a likelier one, and to a
 * less likely one as often as its weight says. Each step draws its candidate, then one random number.
 */
export const getMetropolisSamples = <State>(
  { start, getLogWeight, getCandidate }: MetropolisProblem<State>,
  options: MetropolisOptions = {},
  random: () => number = Math.random,
): MetropolisSamples<State> => {
  const { sampleCount, burnInCount, stepsPerSample } = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(sampleCount, 1, "sample count");
  assertWholeNumber(burnInCount, 0, "burn in count");
  assertWholeNumber(stepsPerSample, 1, "steps per sample");
  let state = start;
  let logWeight = getLogWeight(start);
  let acceptedCount = 0;
  const samples: State[] = [];
  const stepCount = burnInCount + sampleCount * stepsPerSample;
  for (let step = 1; step <= stepCount; step++) {
    const candidate = getCandidate(state, random);
    const candidateWeight = getLogWeight(candidate);
    if (Math.log(random()) < candidateWeight - logWeight) {
      state = candidate;
      logWeight = candidateWeight;
      acceptedCount++;
    }
    if (step > burnInCount && (step - burnInCount) % stepsPerSample === 0) samples.push(state);
  }
  return { samples, acceptedShare: acceptedCount / stepCount };
};
