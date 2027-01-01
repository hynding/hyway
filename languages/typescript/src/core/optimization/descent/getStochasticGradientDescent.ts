import { assertBetween } from "../../assertions/assertBetween.js";
import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getShuffledArray } from "../../data-structures/arrays/getShuffledArray.js";
import { getNextMotion } from "./getNextMotion.js";
import type { Motion } from "./Motion.js";
import type { StochasticDescentOptions } from "./StochasticDescentOptions.js";
import type { StochasticDescentProblem } from "./StochasticDescentProblem.js";

const DEFAULT_OPTIONS: Required<StochasticDescentOptions> = {
  learningRate: 0.01,
  momentum: 0,
  epochCount: 10,
  batchSize: 1,
};

/** The mean slope at `point` over the samples of a batch. */
const getBatchGradient = (
  { getSampleGradient }: StochasticDescentProblem,
  point: readonly number[],
  batch: readonly number[],
): number[] => {
  const gradients = batch.map((sample) => getSampleGradient(point, sample));
  return point.map(
    (_, index) =>
      gradients.reduce((sum, gradient) => sum + getRequiredItem(gradient, index), 0) / batch.length,
  );
};

/**
 * Stochastic gradient descent: steps down the slope of a few samples at a time, so it moves often and
 * not always straight down. Each epoch goes through all samples once, shuffled anew. Gives the
 * point it ends at.
 */
export const getStochasticGradientDescent = (
  problem: StochasticDescentProblem,
  options: StochasticDescentOptions = {},
  random: () => number = Math.random,
): readonly number[] => {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const { batchSize, epochCount } = settings;
  assertPositive(settings.learningRate, "learning rate");
  assertBetween(settings.momentum, [0, 1], "momentum");
  assertWholeNumber(epochCount, 0, "epoch count");
  assertWholeNumber(batchSize, 1, "batch size");
  assertWholeNumber(problem.sampleCount, 1, "sample count");
  const samples = Array.from({ length: problem.sampleCount }, (_, sample) => sample);
  let motion: Motion = { point: problem.start, velocity: problem.start.map(() => 0) };
  for (let epoch = 0; epoch < epochCount; epoch++) {
    const shuffled = getShuffledArray(samples, random);
    for (let from = 0; from < shuffled.length; from += batchSize) {
      const batch = shuffled.slice(from, from + batchSize);
      motion = getNextMotion(motion, getBatchGradient(problem, motion.point, batch), settings);
    }
  }
  return motion.point;
};
