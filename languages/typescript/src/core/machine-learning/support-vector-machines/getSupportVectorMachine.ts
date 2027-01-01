import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getLabelIndices } from "../getLabelIndices.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import type { SupportVectorMachine } from "./SupportVectorMachine.js";
import type { SupportVectorOptions } from "./SupportVectorOptions.js";

const DEFAULT_OPTIONS: Required<SupportVectorOptions> = {
  penalty: 1,
  tolerance: 1e-3,
  maxSteps: 10_000,
};
/** The least two samples count as apart, so that no step divides by 0. */
const LEAST_DISTANCE = 1e-12;

/** A sample while the machine learns: weights of the first label go from 0 up, of the second down. */
interface Pull {
  weight: number;
  readonly low: number;
  readonly high: number;
  /** How far the score, without the bias, falls short of the sample's own side: 1 or -1. */
  shortfall: number;
}

/** The pair whose weights are furthest from fitting one bias: one to raise and one to lower. */
const getWorstPair = (pulls: readonly Pull[]): { raised: number; lowered: number } => {
  let raised = -1;
  let lowered = -1;
  pulls.forEach(({ weight, low, high, shortfall }, index) => {
    if (weight < high && !((pulls[raised]?.shortfall ?? -Infinity) >= shortfall)) raised = index;
    if (weight > low && !((pulls[lowered]?.shortfall ?? Infinity) <= shortfall)) lowered = index;
  });
  return { raised, lowered };
};

/** Shifts weight between the worst pair, over and over, until one bias fits all. Gives that bias. */
const settle = (
  pulls: readonly Pull[],
  getLikeness: (index: number, other: number) => number,
  { tolerance, maxSteps }: Required<SupportVectorOptions>,
): number => {
  for (let step = 0; ; step++) {
    const { raised, lowered } = getWorstPair(pulls);
    const up = getRequiredItem(pulls, raised);
    const down = getRequiredItem(pulls, lowered);
    const gap = up.shortfall - down.shortfall;
    if (gap <= tolerance || step >= maxSteps) return (up.shortfall + down.shortfall) / 2;
    const distance =
      getLikeness(raised, raised) +
      getLikeness(lowered, lowered) -
      2 * getLikeness(raised, lowered);
    const shift = Math.min(
      gap / Math.max(distance, LEAST_DISTANCE),
      up.high - up.weight,
      down.weight - down.low,
    );
    up.weight += shift;
    down.weight -= shift;
    pulls.forEach((pull, index) => {
      pull.shortfall -= shift * (getLikeness(index, raised) - getLikeness(index, lowered));
    });
  }
};

/**
 * A support vector machine: the border between two labels that leaves the widest gap on both sides,
 * straight by default, or bent by a kernel such as `getRadialKernel`. Trained by sequential minimal
 * optimization, two samples at a time, without chance.
 */
export const getSupportVectorMachine = <Label>(
  trainingSet: TrainingSet<Label>,
  options: SupportVectorOptions = {},
  getKernel: SupportVectorMachine<Label>["getKernel"] = getDotProduct,
): SupportVectorMachine<Label> => {
  getTrainingFeatureCount(trainingSet);
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const { penalty } = settings;
  assertPositive(penalty, "penalty");
  assertWholeNumber(settings.maxSteps, 0, "max steps");
  const { samples } = trainingSet;
  const { distinct, indices } = getLabelIndices(trainingSet.labels);
  const [label, otherLabel, ...rest] = distinct;
  if (label === undefined || otherLabel === undefined || rest.length > 0) {
    throw new RangeError("a support vector machine needs exactly two labels");
  }
  const likenesses = samples.map((sample) => samples.map((other) => getKernel(sample, other)));
  const pulls = indices.map((place): Pull =>
    place === 0
      ? { weight: 0, low: 0, high: penalty, shortfall: 1 }
      : { weight: 0, low: -penalty, high: 0, shortfall: -1 },
  );
  const getLikeness = (index: number, other: number): number =>
    getRequiredItem(getRequiredItem(likenesses, index), other);
  const bias = settle(pulls, getLikeness, settings);
  const vectors = samples
    .map((sample, index) => ({ sample, weight: getRequiredItem(pulls, index).weight }))
    .filter(({ weight }) => weight !== 0);
  return { labels: [label, otherLabel], vectors, bias, getKernel };
};
