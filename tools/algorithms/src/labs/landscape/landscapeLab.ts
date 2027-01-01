import { getSeededRandom } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { SCENE, SETTINGS } from "./constants.ts";
import type { Descent } from "./Descent.ts";
import { getLandscapeMarks, PLOT } from "./getLandscapeMarks.ts";
import { LANDSCAPE_METHODS } from "./LANDSCAPE_METHODS.ts";
import { LANDSCAPES } from "./LANDSCAPES.ts";
import type { Whereabouts } from "./Whereabouts.ts";

const COST_DIGITS = 4;
const BEST_RADIUS = 8;
const OTHER_RADIUS = 4.5;

const getDescent = (values: LabValues): Descent => {
  const getCost = LANDSCAPES[values.landscape ?? ""];
  if (getCost === undefined) throw new RangeError("there is no such landscape");
  return {
    getCost,
    start: getListedNumbers(values.from),
    learningRate: getNumberValue(values, "rate"),
    momentum: getNumberValue(values, "momentum"),
    getRandom: () => getSeededRandom(getNumberValue(values, "seed")),
  };
};

/** Where a method is, over the way its best point has come. */
const getWayMarks = (way: readonly Whereabouts[]): Mark[] => {
  const last = way.at(-1);
  if (last === undefined) return [];
  const points = way
    .map(({ best }) => best)
    .filter((best) => best.every(Number.isFinite))
    .map(PLOT.getPlace);
  const others = last.others.map((point): Mark => ({
    kind: "dot",
    ...PLOT.getPlace(point),
    radius: OTHER_RADIUS,
    tone: "third",
  }));
  const best: Mark[] = points
    .slice(-1)
    .map((point) => ({ kind: "dot", ...point, radius: BEST_RADIUS, tone: "second" }));
  return [{ kind: "line", points, tone: "second" }, ...others, ...best];
};

const getRun = (values: LabValues): LabRun => {
  const { getWhereabouts, stepName, lastStep, note } = getMethod(LANDSCAPE_METHODS, values);
  const descent = getDescent(values);
  const field = getLandscapeMarks(descent.getCost);
  const getPlace = createStepMemory((step) => getWhereabouts(descent, step));
  return {
    stepName,
    lastStep,
    getFrame: (step) => {
      const way = Array.from({ length: step + 1 }, (_, index) => getPlace(index));
      const { best } = getPlace(step);
      return {
        note,
        marks: [...field, ...getWayMarks(way)],
        facts: [
          ["Cost here", getReadableNumber(descent.getCost(best), COST_DIGITS)],
          ["Point", best.map((value) => getReadableNumber(value)).join(", ")],
          ["Cost at the start", getReadableNumber(descent.getCost(getPlace(0).best), COST_DIGITS)],
        ],
      };
    },
  };
};

/** Looks for the lowest point of a landscape. */
export const landscapeLab: Lab = {
  id: "landscape",
  title: "Go down a landscape",
  section: "Search and optimization",
  summary:
    "The darker the colour, the higher the cost; the lowest point is the answer. Descents follow the slope from one point, the others need no slope at all.",
  size: SCENE,
  settings: [getMethodSetting(LANDSCAPE_METHODS, "gradient"), ...SETTINGS],
  pressing: {
    hint: "Press the landscape to start a descent or an annealing there.",
    reach: 20,
    getPressed: (values, place) => ({
      ...values,
      from: PLOT.getSample(place)
        .map((value) => value.toFixed(2))
        .join(" "),
    }),
  },
  getSources: (values) => getMethod(LANDSCAPE_METHODS, values).sources,
  getRun,
};
