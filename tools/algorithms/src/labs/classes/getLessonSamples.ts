import { getChunkedItems, type TrainingSet } from "hyway/core";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { getPatternSamples } from "../samples/getPatternSamples.ts";
import { HELD_BACK_EVERY } from "./constants.ts";

/** What is kept of each sample added by hand: its two features and its label. */
const ADDED_NUMBERS = 3;

/** Samples to learn from, and others to test what was learnt. */
interface LessonSamples {
  readonly trainingSet: TrainingSet<number>;
  readonly heldBack: TrainingSet<number>;
}

const getPart = (
  { samples, labels }: TrainingSet<number>,
  isIn: (index: number) => boolean,
): TrainingSet<number> => ({
  samples: samples.filter((_, index) => isIn(index)),
  labels: labels.filter((_, index) => isIn(index)),
});

/** The samples that a lab's settings say, of labels below `labelLimit`. Those added by hand are all learnt from. */
export const getLessonSamples = (values: LabValues, labelLimit = Infinity): LessonSamples => {
  const all = getPatternSamples(values);
  const learnt = getPart(all, (index) => index % HELD_BACK_EVERY !== 0);
  const samples = [...learnt.samples];
  const labels = [...learnt.labels];
  for (const [x = 0, y = 0, label = 0] of getChunkedItems(
    getListedNumbers(values.added),
    ADDED_NUMBERS,
  )) {
    samples.push([x, y]);
    labels.push(label);
  }
  const isIn = (label = 0): boolean => label < labelLimit;
  return {
    trainingSet: getPart({ samples, labels }, (index) => isIn(labels[index])),
    heldBack: getPart(all, (index) => index % HELD_BACK_EVERY === 0 && isIn(all.labels[index])),
  };
};
