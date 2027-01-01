import { getMostFrequentIndex } from "../../data-structures/arrays/getMostFrequentIndex.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getTrainingFeatureCount } from "../getTrainingFeatureCount.js";
import type { TrainingSet } from "../TrainingSet.js";
import { getNearestNeighbourIndices } from "./getNearestNeighbourIndices.js";

/** The label most of the `count` nearest samples have; of equally many, that of the nearest. */
export const getNearestNeighbourPrediction = <Label>(
  trainingSet: TrainingSet<Label>,
  sample: readonly number[],
  count: number,
): Label => {
  getTrainingFeatureCount(trainingSet);
  const labels = getNearestNeighbourIndices(trainingSet.samples, sample, count).map((index) =>
    getRequiredItem(trainingSet.labels, index),
  );
  return getRequiredItem(labels, getMostFrequentIndex(labels) ?? 0);
};
