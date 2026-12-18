import { getMean } from "../../math/statistics/getMean.js";
import { getAveragePathLength } from "./getAveragePathLength.js";
import { getPathLength } from "./getPathLength.js";
import type { IsolationForest } from "./IsolationForest.js";

/**
 * How unusual the sample is, in (0, 1]: 2 ^ (-mean path length / average path length of the
 * sample size). Near 1 is an anomaly, 0.5 or below is ordinary.
 */
export const getAnomalyScore = (forest: IsolationForest, sample: readonly number[]): number => {
  const meanPathLength = getMean(forest.trees.map((tree) => getPathLength(tree, sample)));
  return 2 ** (-meanPathLength / getAveragePathLength(forest.sampleSize));
};
