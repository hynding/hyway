import { getEuclideanDistance, getTourLength } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SCENE, SETTINGS } from "./constants.ts";
import { getPlaces } from "./getPlaces.ts";
import { getTourMarks } from "./getTourMarks.ts";
import { TOUR_METHODS } from "./TOUR_METHODS.ts";

const getRun = (values: LabValues): LabRun => {
  const { getFound, getLastStep, stepName, note } = getMethod(TOUR_METHODS, values);
  const places = getPlaces(values);
  const distances = places.map((place) =>
    places.map((other) => getEuclideanDistance([place.x, place.y], [other.x, other.y])),
  );
  const getTourAt = createStepMemory((step) => getFound(distances, step, getValuesRandom(values)));
  const rows = Object.values(TOUR_METHODS).map((method) => {
    const found = method.getFound(
      distances,
      method.getLastStep(places.length),
      getValuesRandom(values),
    );
    return [method.label, getReadableNumber(getTourLength(distances, found.tour), 0)];
  });
  return {
    stepName,
    lastStep: getLastStep(places.length),
    getFrame: (step) => {
      const found = getTourAt(step);
      return {
        note,
        marks: getTourMarks(places, found),
        facts: [
          ["Length of the tour", getReadableNumber(getTourLength(distances, found.tour), 0)],
          ["Places", places.length.toString()],
        ],
        table: { caption: "Every method at its end", head: ["Method", "Length"], rows },
      };
    },
  };
};

/** Looks for a short way round many places. */
export const tourLab: Lab = {
  id: "tours",
  title: "Visit every place",
  section: "Search and optimization",
  summary:
    "The shortest round trip through many places. There are far too many orders to try them all, so each method looks for a good one in its own way.",
  size: SCENE,
  settings: [getMethodSetting(TOUR_METHODS, "ants"), ...SETTINGS],
  pressing: {
    hint: "Press the map to add a place.",
    reach: 20,
    getPressed: (values, { x, y }) => ({
      ...values,
      added: `${values.added ?? ""} ${Math.round(x)} ${Math.round(y)}`.trim(),
    }),
  },
  getSources: (values) => getMethod(TOUR_METHODS, values).sources,
  getRun,
};
