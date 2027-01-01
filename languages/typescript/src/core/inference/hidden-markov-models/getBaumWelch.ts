import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getMatrixSum } from "../../math/linear-algebra/getMatrixSum.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import type { Matrix } from "../../math/linear-algebra/Matrix.js";
import { getMean } from "../../math/statistics/getMean.js";
import { getShares } from "../../math/statistics/getShares.js";
import type { BaumWelchOptions } from "./BaumWelchOptions.js";
import type { BaumWelchResult } from "./BaumWelchResult.js";
import { getStateProbabilities } from "./getStateProbabilities.js";
import type { HiddenMarkovModel } from "./HiddenMarkovModel.js";

type Sequences = readonly (readonly number[])[];

const DEFAULT_OPTIONS: Required<BaumWelchOptions> = { maxRounds: 100, tolerance: 1e-6 };

/** How often each state is expected to have shown each symbol in one sequence. */
const getEmissionCounts = (
  { emissions }: HiddenMarkovModel,
  observations: readonly number[],
  probabilities: Matrix,
): number[][] =>
  emissions.map((row, state) => {
    const counts = row.map(() => 0);
    observations.forEach((symbol, time) => {
      const chance = getRequiredItem(getRequiredItem(probabilities, time), state);
      counts[symbol] = getRequiredItem(counts, symbol) + chance;
    });
    return counts;
  });

/** The model that fits best what the given one makes of the sequences, and how likely they were. */
const getNextModel = (
  model: HiddenMarkovModel,
  sequences: Sequences,
): { next: HiddenMarkovModel; logLikelihood: number } => {
  const found = sequences.map((observations) => {
    const states = getStateProbabilities(model, observations);
    if (states === null) throw new RangeError("the model cannot show these observations");
    return {
      ...states,
      emissionCounts: getEmissionCounts(model, observations, states.probabilities),
    };
  });
  const transitions = found.map(({ transitionCounts }) => transitionCounts).reduce(getMatrixSum);
  const emissions = found.map(({ emissionCounts }) => emissionCounts).reduce(getMatrixSum);
  const starts = found.map(({ probabilities }) => getRequiredItem(probabilities, 0));
  // A state that is never met keeps the chances it has.
  const getRows = (counts: Matrix, known: Matrix): Matrix =>
    counts.map((row, state) => getShares(row) ?? getRequiredItem(known, state));
  return {
    next: {
      start: getTransposedMatrix(starts).map(getMean),
      transitions: getRows(transitions, model.transitions),
      emissions: getRows(emissions, model.emissions),
    },
    logLikelihood: found.reduce((sum, { logLikelihood }) => sum + logLikelihood, 0),
  };
};

/**
 * Baum–Welch: learns a hidden Markov model from sequences of observations alone, by putting `start`
 * right over and over. It ends at the best model near `start`, so states that begin alike stay alike.
 */
export const getBaumWelch = (
  start: HiddenMarkovModel,
  sequences: Sequences,
  options: BaumWelchOptions = {},
): BaumWelchResult => {
  const { maxRounds, tolerance } = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(maxRounds, 0, "max rounds");
  if (sequences.length === 0 || sequences.some((observations) => observations.length === 0)) {
    throw new RangeError("sequences must not be empty");
  }
  let model = start;
  let logLikelihood = -Infinity;
  for (let round = 0; round < maxRounds; round++) {
    const better = getNextModel(model, sequences);
    const gain = better.logLikelihood - logLikelihood;
    ({ next: model, logLikelihood } = better);
    if (gain <= tolerance) return { model, logLikelihood, isSettled: true };
  }
  return { model, logLikelihood, isSettled: false };
};
