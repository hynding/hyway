import {
  getLogSum,
  getMean,
  getMetropolisSamples,
  getRandomNormal,
  getSquaredDistance,
  getTransposedMatrix,
} from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getFieldMarks } from "../../lab/getFieldMarks.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import {
  DOT_RADIUS,
  FIELD,
  PLOT,
  SCENE,
  SETTINGS,
  SHAPES,
  START,
  STEPS,
  STRIDE,
} from "./constants.ts";

const FIELD_STRENGTH = 0.55;
/** The last samples whose way is drawn. */
const TRAIL_LENGTH = 20;

/** How far off in widths, squared and halved: the logarithm of a normal weight, turned around. */
const getOffness = (value: number, width: number): number => (value / width) ** 2 / 2;

/** The logarithm of how likely each place is, but for a number that is the same everywhere. */
const LOG_WEIGHTS: Readonly<Record<string, (point: readonly number[]) => number>> = {
  ring: ([x = 0, y = 0]) => -getOffness(Math.hypot(x, y) - SHAPES.ring.radius, SHAPES.ring.width),
  hills: (point) =>
    getLogSum(
      SHAPES.hills.middles.map(
        (middle) => -getSquaredDistance(point, middle) / (2 * SHAPES.hills.width ** 2),
      ),
    ),
  banana: ([x = 0, y = 0]) => {
    const { width, height, bend } = SHAPES.banana;
    return -getOffness(x, width) - getOffness(y - bend * x ** 2 + 1, height);
  },
};

/** Places drawn so far over how likely each place is, and the way the last of them took. */
const getDrawMarks = (samples: readonly (readonly number[])[]): Mark[] => {
  const places = samples.map(PLOT.getPlace);
  const dots = places.map((place): Mark => ({
    kind: "dot",
    ...place,
    radius: DOT_RADIUS,
    tone: "second",
  }));
  return [...dots, { kind: "line", points: places.slice(-TRAIL_LENGTH), tone: "strong" }];
};

const getRun = (values: LabValues): LabRun => {
  const getLogWeight = LOG_WEIGHTS[values.shape ?? ""];
  if (getLogWeight === undefined) throw new RangeError("there is no such shape");
  const reach = getNumberValue(values, "reach");
  const getSamples = createStepMemory((step) =>
    getMetropolisSamples<readonly number[]>(
      {
        start: START,
        getLogWeight,
        getCandidate: (point, random) =>
          point.map((value) => getRandomNormal(value, reach, random)),
      },
      { sampleCount: step * STRIDE, burnInCount: 0, stepsPerSample: 1 },
      getValuesRandom(values),
    ),
  );
  const field = getFieldMarks(SCENE, FIELD, (middle) => ({
    tone: "first",
    strength: Math.min(Math.exp(getLogWeight(PLOT.getSample(middle))), 1) * FIELD_STRENGTH,
  }));
  return {
    stepName: "stage",
    firstStep: 1,
    lastStep: STEPS,
    getFrame: (step) => {
      const { samples, acceptedShare } = getSamples(step);
      const mean = getTransposedMatrix(samples).map(getMean);
      return {
        note: "From where it is, it tries a place nearby: a likelier one it goes to, a less likely one only sometimes, or it stays and counts its place again. A reach too small creeps, one too large stays.",
        marks: [...field, ...getDrawMarks(samples)],
        facts: [
          ["Samples", samples.length.toString()],
          ["Moves taken", getReadableShare(acceptedShare)],
          ["Mean of the samples", mean.map((value) => getReadableNumber(value)).join(", ")],
        ],
      };
    },
  };
};

/** Draws samples from what can only be weighed. */
export const drawLab: Lab = {
  id: "draws",
  title: "Draw by weight",
  section: "Statistics and inference",
  summary:
    "The darker, the likelier. Markov chain Monte Carlo draws places as often as they are likely and never has to add up all the weights: it only compares two at a time.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => ["inference/markov-chains/getMetropolisSamples"],
  getRun,
};
