import type { TrainingSet } from "hyway/core";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SAMPLE_COUNT } from "./constants.ts";
import { SAMPLE_PATTERNS } from "./SAMPLE_PATTERNS.ts";

const isPattern = (name: string): name is keyof typeof SAMPLE_PATTERNS =>
  Object.hasOwn(SAMPLE_PATTERNS, name);

/** Samples in the pattern that a lab's setting `pattern` names, as many of each label. */
export const getPatternSamples = (values: LabValues): TrainingSet<number> => {
  const { pattern = "" } = values;
  if (!isPattern(pattern)) throw new RangeError(`there is no pattern "${pattern}"`);
  const { labelCount, getSample } = SAMPLE_PATTERNS[pattern];
  const random = getValuesRandom(values);
  const labels = Array.from({ length: SAMPLE_COUNT }, (_, index) => index % labelCount);
  return { labels, samples: labels.map((label) => getSample(label, random)) };
};
