import { assertBetween } from "../../assertions/assertBetween.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRandomItem } from "../../data-structures/arrays/getRandomItem.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getShuffledArray } from "../../data-structures/arrays/getShuffledArray.js";
import { getFeatureCount } from "../../machine-learning/getFeatureCount.js";
import type { GrowingMapOptions } from "./GrowingMapOptions.js";
import type { MapNode } from "./MapNode.js";
import { OpenMap } from "./OpenMap.js";

const DEFAULT_OPTIONS: Required<GrowingMapOptions> = {
  spreadFactor: 0.5,
  learningRate: 0.3,
  growingEpochCount: 10,
  smoothingEpochCount: 10,
};

const FIRST_PLACES = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

const assertOptions = (options: Required<GrowingMapOptions>): void => {
  const { spreadFactor } = options;
  if (!(spreadFactor > 0 && spreadFactor < 1)) {
    throw new RangeError("spread factor must be above 0 and below 1");
  }
  assertBetween(options.learningRate, [0, 1], "learning rate");
  assertWholeNumber(options.growingEpochCount, 0, "growing epoch count");
  assertWholeNumber(options.smoothingEpochCount, 0, "smoothing epoch count");
};

/**
 * A growing self-organizing map: nodes on a grid that come to lie among the samples, neighbours on
 * the map near each other, so that it shows in two dimensions what the samples are like. It starts
 * from four nodes and grows at its edge where the samples are not met well. Features of much the same
 * size count alike.
 */
export const getGrowingMap = (
  samples: readonly (readonly number[])[],
  options: GrowingMapOptions = {},
  random: () => number = Math.random,
): MapNode[] => {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const featureCount = getFeatureCount(samples);
  assertOptions(settings);
  const { spreadFactor, learningRate, growingEpochCount, smoothingEpochCount } = settings;
  const threshold = -featureCount * Math.log(spreadFactor);
  const map = new OpenMap();
  for (const place of FIRST_PLACES) map.add(place, getRandomItem(samples, random) ?? []);
  const epochCount = growingEpochCount + smoothingEpochCount;
  for (let epoch = 0; epoch < epochCount; epoch++) {
    map.forgetErrors();
    getShuffledArray([...samples.keys()], random).forEach((index, place) => {
      const progress = (epoch + place / samples.length) / epochCount;
      const nearest = map.learn(getRequiredItem(samples, index), learningRate * (1 - progress));
      if (epoch < growingEpochCount) map.grow(nearest, threshold);
    });
  }
  return map.nodes;
};
