import { getHighestIndex } from "../../data-structures/arrays/getHighestIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getNaiveBayesProbabilities } from "./getNaiveBayesProbabilities.js";
import type { NaiveBayesClass } from "./NaiveBayesClass.js";

/** The label of the likeliest class for the sample, the first of equally likely ones. */
export const getNaiveBayesPrediction = <Label>(
  classes: readonly NaiveBayesClass<Label>[],
  sample: readonly number[],
): Label =>
  getRequiredItem(classes, getHighestIndex(getNaiveBayesProbabilities(classes, sample)) ?? 0).label;
