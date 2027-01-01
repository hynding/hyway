import {
  getEuclideanDistance,
  getFilteredEstimates,
  getMean,
  getRandomNormal,
  getRequiredItem,
  type KalmanEstimate,
  type KalmanModel,
  type Vector,
} from "hyway/core";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { BLOCKED, DOT_RADIUS, FIRST_DOUBT, SCENE, SETTINGS, STEP_COUNT, WAY } from "./constants.ts";

const DOUBT_STRENGTH = 0.18;

type Place = readonly [number, number];

/** Where the thing that is followed really is at a step. */
const getTruePlace = (step: number): Place => {
  const angle = (2 * Math.PI * WAY.turns * step) / STEP_COUNT;
  return [
    SCENE.width / 2 + WAY.across * Math.sin(angle),
    SCENE.height / 2 + WAY.up * Math.sin(2 * angle),
  ];
};

/** Each step's measured place, or null where the view is blocked. */
const getMeasurements = (values: LabValues): (Place | null)[] => {
  const random = getValuesRandom(values);
  const noise = getNumberValue(values, "noise");
  return Array.from({ length: STEP_COUNT }, (_, step) => {
    const [x, y] = getTruePlace(step);
    const place = [getRandomNormal(x, noise, random), getRandomNormal(y, noise, random)] as const;
    const isBlocked = values.view === "blocked" && step >= BLOCKED.from && step < BLOCKED.to;
    return isBlocked ? null : place;
  });
};

const getDiagonal = (values: readonly number[]): number[][] =>
  values.map((value, row) => values.map((_, column) => (row === column ? value : 0)));

/** Something that goes on at the speed it has, x and y and then their speeds, and is seen where it is. */
const getModel = (values: LabValues): KalmanModel => {
  const turning = getNumberValue(values, "turning") ** 2;
  const noise = getNumberValue(values, "noise") ** 2;
  return {
    transition: [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    transitionNoise: getDiagonal([0, 0, turning, turning]),
    measurement: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ],
    measurementNoise: getDiagonal([noise, noise]),
  };
};

const getEstimates = (values: LabValues, measurements: (Place | null)[]): KalmanEstimate[] => {
  const { place, speed } = FIRST_DOUBT;
  const mean = [SCENE.width / 2, SCENE.height / 2, 0, 0];
  const start = { mean, covariance: getDiagonal([place, place, speed, speed]) };
  return getFilteredEstimates(getModel(values), start, measurements);
};

const getPlace = ([x = 0, y = 0]: readonly number[]): Vector => ({ x, y });

/** How far estimates, as far as there are any, are from the truth on average. */
const getMeanMiss = (places: readonly (readonly number[] | null)[]): string => {
  const misses = places.flatMap((place, step) =>
    place === null ? [] : [getEuclideanDistance(place.slice(0, 2), getTruePlace(step))],
  );
  return getReadableNumber(getMean(misses), 1);
};

/** How unsure an estimate is of its place: one standard deviation. */
const getDoubt = ({ covariance }: KalmanEstimate): number =>
  Math.sqrt(getRequiredItem(getRequiredItem(covariance, 0), 0));

const getMarks = (
  measurements: readonly (Place | null)[],
  estimates: readonly KalmanEstimate[],
): Mark[] => {
  const truth = measurements.map((_, step) => getPlace(getTruePlace(step)));
  const guess = estimates.map(({ mean }) => getPlace(mean));
  const last = estimates.at(-1);
  const doubt: Mark[] =
    last === undefined
      ? []
      : [
          {
            kind: "dot",
            ...getPlace(last.mean),
            radius: 2 * getDoubt(last),
            tone: "second",
            strength: DOUBT_STRENGTH,
            label: "where it is likely to be",
          },
          { kind: "dot", ...getPlace(last.mean), radius: 2 * DOT_RADIUS, tone: "second" },
        ];
  const seen = measurements.flatMap((place): Mark[] =>
    place === null
      ? []
      : [{ kind: "dot", ...getPlace(place), radius: DOT_RADIUS, tone: "first", label: "measured" }],
  );
  return [
    { kind: "line", points: truth, tone: "muted", stroke: "dashed" },
    ...seen,
    { kind: "line", points: guess, tone: "second" },
    ...doubt,
  ];
};

const getRun = (values: LabValues): LabRun => {
  const measurements = getMeasurements(values);
  const estimates = getEstimates(values, measurements);
  return {
    stepName: "measurement",
    firstStep: 1,
    lastStep: STEP_COUNT,
    getFrame: (step) => {
      const seen = measurements.slice(0, step);
      const known = estimates.slice(0, step);
      return {
        note:
          seen.at(-1) === null
            ? "Nothing is to be seen. The filter goes on at the speed it knows, and grows less and less sure."
            : "Each measurement pulls the estimate towards it, by as much as the filter trusts it beside what it already knows.",
        marks: getMarks(seen, known),
        facts: [
          ["Measurements off on average", getMeanMiss(seen)],
          ["Estimates off on average", getMeanMiss(known.map(({ mean }) => mean))],
          ["Unsure by", getReadableNumber(getDoubt(getRequiredItem(known, step - 1)), 1)],
        ],
      };
    },
  };
};

/** Follows something that is measured a little off. */
export const trackLab: Lab = {
  id: "track",
  title: "Follow a track",
  section: "Statistics and inference",
  summary:
    "Something moves along the dashed line and is measured a little off, the blue dots. The Kalman filter, in orange, knows neither the line nor the speed; the circle is where it takes the thing to be.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => [
    "inference/filtering/getFilteredEstimates",
    "inference/filtering/getPredictedEstimate",
    "inference/filtering/getCorrectedEstimate",
  ],
  getRun,
};
