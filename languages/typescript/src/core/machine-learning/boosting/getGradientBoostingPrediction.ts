import { getDecisionTreePrediction } from "../decision-trees/getDecisionTreePrediction.js";
import type { GradientBoosting } from "./GradientBoosting.js";

/** The base and the counted share of every tree's correction for the sample, added up. */
export const getGradientBoostingPrediction = (
  { base, learningRate, trees }: GradientBoosting,
  sample: readonly number[],
): number =>
  trees.reduce((sum, tree) => sum + learningRate * getDecisionTreePrediction(tree, sample), base);
