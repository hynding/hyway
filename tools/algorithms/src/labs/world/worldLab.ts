import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { CELL, GRID, SCENE, SETTINGS } from "./constants.ts";
import { getGridWorld } from "./getGridWorld.ts";
import { getPolicyWorth } from "./getPolicyWorth.ts";
import { getWorldMarks } from "./getWorldMarks.ts";
import { WORLD_METHODS } from "./WORLD_METHODS.ts";

const PERCENT = 100;

const getRun = (values: LabValues): LabRun => {
  const { getKnowledge, stepName, lastStep, note } = getMethod(WORLD_METHODS, values);
  const { cells, process } = getGridWorld(values);
  const curiosity = getNumberValue(values, "curiosity") / PERCENT;
  const getKnown = createStepMemory((step) =>
    getKnowledge(process, step, { curiosity, random: getValuesRandom(values) }),
  );
  const best = WORLD_METHODS["value-iteration"]?.getKnowledge(process, PERCENT, {
    curiosity,
    random: getValuesRandom(values),
  });
  const bestWorth = best === undefined ? NaN : getPolicyWorth(process, best.chances);
  return {
    stepName,
    lastStep,
    getFrame: (step) => {
      const { chances, worths } = getKnown(step);
      return {
        note,
        marks: getWorldMarks(cells, chances, worths),
        facts: [
          [
            "Reward from the start, later ones worth less",
            getReadableNumber(getPolicyWorth(process, chances)),
          ],
          ["The most there is to get", getReadableNumber(bestWorth)],
        ],
      };
    },
  };
};

/** Learns how to act in a small world. */
export const worldLab: Lab = {
  id: "world",
  title: "Learn to act",
  section: "Machine learning",
  summary:
    "Get from the start to the goal (10 points) past the pits (minus 10); every step costs a little, and the ground is slippery. Arrows say where to go, colours and numbers what a place is worth.",
  size: SCENE,
  settings: [getMethodSetting(WORLD_METHODS, "q-learning"), ...SETTINGS],
  pressing: {
    hint: "Press a cell to make it a wall, then a pit, then open ground again.",
    reach: CELL,
    getPressed: (values, { x, y }) => {
      const column = Math.min(Math.floor(x / CELL), GRID.width - 1);
      const row = Math.min(Math.floor(y / CELL), GRID.height - 1);
      const cell = row * GRID.width + column;
      return { ...values, changed: `${values.changed ?? ""} ${cell}`.trim() };
    },
  },
  getSources: (values) => getMethod(WORLD_METHODS, values).sources,
  getRun,
};
