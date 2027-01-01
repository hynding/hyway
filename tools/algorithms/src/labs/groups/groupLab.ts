import { getRandomNumber, getSeededRandom } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { ACROSS, SCENE, UP } from "../samples/constants.ts";
import { getPatternSamples } from "../samples/getPatternSamples.ts";
import { getPatternSetting } from "../samples/getPatternSetting.ts";
import { SETTINGS, STREWN_COUNT } from "./constants.ts";
import { GROUP_METHODS } from "./GROUP_METHODS.ts";

/** The samples of a pattern, and a few that belong nowhere. */
const getSamples = (values: LabValues): (readonly number[])[] => {
  const random = getSeededRandom(getNumberValue(values, "seed"));
  const strewn = Array.from({ length: STREWN_COUNT }, () =>
    [ACROSS, UP].map(([low, high]) => getRandomNumber(low, high, random)),
  );
  return [...getPatternSamples(values).samples, ...strewn];
};

const getRun = (values: LabValues): LabRun => {
  const method = getMethod(GROUP_METHODS, values);
  const { getLearner, getLastStep, stepName, firstStep = 0, note } = method;
  const samples = getSamples(values);
  const getRandom = (): (() => number) => getSeededRandom(getNumberValue(values, "chance"));
  const getFound = createStepMemory(getLearner({ samples, values, getRandom }));
  return {
    stepName,
    firstStep,
    lastStep: getLastStep(samples.length, values),
    getFrame: (step) => ({ note, ...getFound(step) }),
  };
};

/** Finds groups in samples that nobody has labelled. */
export const groupLab: Lab = {
  id: "groups",
  title: "Find groups",
  section: "Machine learning",
  summary:
    "Samples without labels, and a few strewn about that belong nowhere. Each method has its own idea of what makes a group; try each on rings and stripes.",
  size: SCENE,
  settings: [
    getMethodSetting(GROUP_METHODS, "mixture"),
    getPatternSetting("stretched"),
    ...SETTINGS,
  ],
  getSources: (values) => getMethod(GROUP_METHODS, values).sources,
  getRun,
};
