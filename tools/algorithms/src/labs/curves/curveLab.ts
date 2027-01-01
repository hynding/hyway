import {
  getMean,
  getRandomNormal,
  getRandomNumber,
  getRequiredItem,
  getSeededRandom,
  type TrainingSet,
} from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import {
  ACROSS,
  CURVE_POINTS,
  PLOT,
  SAMPLE_COUNT,
  SAMPLE_RADIUS,
  SCENE,
  SETTINGS,
  STRAY,
} from "./constants.ts";
import { CURVE_METHODS } from "./CURVE_METHODS.ts";
import { CURVES } from "./CURVES.ts";

const ERROR_DIGITS = 4;

/** The curve that a lab's settings name. */
const getCurve = ({ curve = "" }: LabValues): ((x: number) => number) => {
  const chosen = CURVES[curve];
  if (chosen === undefined) throw new RangeError(`there is no curve "${curve}"`);
  return chosen;
};

const getTrainingSet = (values: LabValues): TrainingSet<number> => {
  const getHeight = getCurve(values);
  const random = getValuesRandom(values);
  const places = Array.from({ length: SAMPLE_COUNT }, () => getRandomNumber(-1, 1, random));
  return {
    samples: places.map((x) => [x]),
    labels: places.map((x) => getRandomNormal(getHeight(x), STRAY, random)),
  };
};

const getCurveMark = (getHeight: (x: number) => number): readonly { x: number; y: number }[] => {
  const [left, right] = ACROSS;
  return Array.from({ length: CURVE_POINTS + 1 }, (_, index) => {
    const x = left + (index / CURVE_POINTS) * (right - left);
    return PLOT.getPlace([x, getHeight(x)]);
  });
};

const getSampleMarks = ({ samples, labels }: TrainingSet<number>): Mark[] =>
  samples.map(([x = 0], index) => ({
    kind: "dot",
    ...PLOT.getPlace([x, getRequiredItem(labels, index)]),
    radius: SAMPLE_RADIUS,
    tone: "first",
  }));

/** How far off `getGuess` is from a height at each place on average, squared. */
const getError = (
  places: readonly number[],
  getGuess: (x: number) => number,
  getHeight: (x: number, index: number) => number,
): string =>
  getReadableNumber(
    getMean(places.map((x, index) => (getGuess(x) - getHeight(x, index)) ** 2)),
    ERROR_DIGITS,
  );

const getRun = (values: LabValues): LabRun => {
  const { getLearner, stepName, lastStep, note } = getMethod(CURVE_METHODS, values);
  const trainingSet = getTrainingSet(values);
  const getHeight = getCurve(values);
  const getRandom = (): (() => number) => getSeededRandom(getNumberValue(values, "chance"));
  const getGuesser = createStepMemory(getLearner({ trainingSet, values, getRandom }));
  const places = trainingSet.samples.map(([x = 0]) => x);
  return {
    stepName,
    firstStep: 1,
    lastStep,
    getFrame: (step) => {
      const getGuess = getGuesser(step);
      return {
        note,
        marks: [
          { kind: "line", points: getCurveMark(getHeight), tone: "muted", stroke: "dashed" },
          ...getSampleMarks(trainingSet),
          { kind: "line", points: getCurveMark(getGuess), tone: "second", stroke: "thick" },
        ],
        facts: [
          [
            "Squared error on the samples",
            getError(places, getGuess, (_, index) => getRequiredItem(trainingSet.labels, index)),
          ],
          ["Squared error against the true curve", getError(places, getGuess, getHeight)],
        ],
      };
    },
  };
};

/** Learns from samples which number belongs where. */
export const curveLab: Lab = {
  id: "curves",
  title: "Learn a curve",
  section: "Machine learning",
  summary:
    "Samples that stray from the dashed curve. Each method sees the samples alone and draws the curve it takes to be behind them.",
  size: SCENE,
  settings: [getMethodSetting(CURVE_METHODS, "boosting"), ...SETTINGS],
  getSources: (values) => getMethod(CURVE_METHODS, values).sources,
  getRun,
};
