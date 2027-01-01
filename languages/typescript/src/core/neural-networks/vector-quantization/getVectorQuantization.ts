import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomSubset } from "../../data-structures/arrays/getRandomSubset.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getShuffledArray } from "../../data-structures/arrays/getShuffledArray.js";
import { getLabelIndices } from "../../machine-learning/getLabelIndices.js";
import { getTrainingFeatureCount } from "../../machine-learning/getTrainingFeatureCount.js";
import type { TrainingSet } from "../../machine-learning/TrainingSet.js";
import { getNearestIndex } from "../../math/geometry/getNearestIndex.js";
import { getPointBetween } from "../../math/geometry/getPointBetween.js";
import type { VectorQuantizationOptions } from "./VectorQuantizationOptions.js";

const DEFAULT_OPTIONS: Required<VectorQuantizationOptions> = {
  prototypesPerLabel: 1,
  learningRate: 0.3,
  epochCount: 20,
};

/** Random samples of each label, in order of its first appearance. */
const getFirstPrototypes = <Label>(
  { samples, labels }: TrainingSet<Label>,
  prototypesPerLabel: number,
  random: () => number,
): { samples: (readonly number[])[]; labels: Label[] } => {
  const { distinct, indices } = getLabelIndices(labels);
  const prototypes = distinct.flatMap((label, labelIndex) => {
    const own = samples.filter((_, index) => indices[index] === labelIndex);
    const picked = getRandomSubset(own, Math.min(prototypesPerLabel, own.length), random);
    return picked.map((sample) => ({ sample, label }));
  });
  return {
    samples: prototypes.map(({ sample }) => sample),
    labels: prototypes.map(({ label }) => label),
  };
};

/**
 * Learning vector quantization: a few prototypes that stand for all samples of a training set. Each
 * sample pulls the nearest prototype when it has its label, and pushes it away when it has not. The
 * prototypes are a training set themselves, so the nearest neighbour among them tells a label.
 */
export const getVectorQuantization = <Label>(
  trainingSet: TrainingSet<Label>,
  options: VectorQuantizationOptions = {},
  random: () => number = Math.random,
): TrainingSet<Label> => {
  const { prototypesPerLabel, learningRate, epochCount } = { ...DEFAULT_OPTIONS, ...options };
  getTrainingFeatureCount(trainingSet);
  assertWholeNumber(prototypesPerLabel, 1, "prototypes per label");
  assertBetween(learningRate, [0, 1], "learning rate");
  assertWholeNumber(epochCount, 0, "epoch count");
  const { samples, labels } = trainingSet;
  const prototypes = getFirstPrototypes(trainingSet, prototypesPerLabel, random);
  const stepCount = epochCount * samples.length;
  for (let step = 0; step < stepCount;) {
    for (const index of getShuffledArray([...samples.keys()], random)) {
      const sample = getRequiredItem(samples, index);
      const nearest = getNearestIndex(prototypes.samples, sample) ?? 0;
      const share = learningRate * (1 - step / stepCount);
      const isOwn = prototypes.labels[nearest] === labels[index];
      const prototype = getRequiredItem(prototypes.samples, nearest);
      prototypes.samples[nearest] = getPointBetween(prototype, sample, isOwn ? share : -share);
      step++;
    }
  }
  return prototypes;
};
