import { getMean } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { LESSON_LENGTH, ROLL_COUNT, SCENE, SETTINGS } from "./constants.ts";
import { getDiceMarks } from "./getDiceMarks.ts";
import { getDiceRolls } from "./getDiceRolls.ts";
import { HIDDEN_METHODS } from "./HIDDEN_METHODS.ts";

const getRun = (values: LabValues): LabRun => {
  const { stepName, lastStep, note, getSeenCount, getTold } = getMethod(HIDDEN_METHODS, values);
  const random = getValuesRandom(values);
  const shown = getDiceRolls(ROLL_COUNT, random);
  const lesson = getDiceRolls(LESSON_LENGTH, random).rolls;
  const getToldAt = createStepMemory((step) =>
    getTold(shown.rolls.slice(0, getSeenCount(step)), lesson, step),
  );
  return {
    stepName,
    firstStep: 1,
    lastStep,
    getFrame: (step) => {
      const count = getSeenCount(step);
      const { told, chances, findings } = getToldAt(step);
      const right = told.map((die, roll) => (die === shown.dice[roll] ? 1 : 0));
      return {
        note,
        marks: getDiceMarks({
          rolls: shown.rolls.slice(0, count),
          dice: shown.dice.slice(0, count),
          told,
          chances,
        }),
        facts: [["Dice told right", getReadableShare(getMean(right))], ...findings],
      };
    },
  };
};

/** Tells what cannot be seen from what can. */
export const hiddenLab: Lab = {
  id: "hidden",
  title: "See what is hidden",
  section: "Statistics and inference",
  summary:
    "A player has two dice, one of them loaded to show a six three times in five, and changes them now and then out of sight. The rolls are all there is to go by.",
  size: SCENE,
  settings: [getMethodSetting(HIDDEN_METHODS, "forward-backward"), ...SETTINGS],
  getSources: (values) => getMethod(HIDDEN_METHODS, values).sources,
  getRun,
};
