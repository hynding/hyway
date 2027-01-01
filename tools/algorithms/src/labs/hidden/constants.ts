import type { HiddenMarkovModel } from "hyway/core";
import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SIDES = 6;
const FAIR = new Array<number>(SIDES).fill(1 / SIDES);

/** A player with a fair die and a loaded one, which shows a six three times in five. */
export const TRUE_MODEL: HiddenMarkovModel = {
  start: [0.5, 0.5],
  transitions: [
    [0.95, 0.05],
    [0.1, 0.9],
  ],
  emissions: [FAIR, [0.08, 0.08, 0.08, 0.08, 0.08, 0.6]],
};

/** What is known before learning: that there are two dice, and one shows somewhat more sixes. */
export const FIRST_MODEL: HiddenMarkovModel = {
  start: [0.5, 0.5],
  transitions: [
    [0.8, 0.2],
    [0.2, 0.8],
  ],
  emissions: [FAIR, [0.15, 0.15, 0.15, 0.15, 0.15, 0.25]],
};

export const ROLL_COUNT = 60;
/** Rolls that the model is learnt from: many more than are shown. */
export const LESSON_LENGTH = 1500;
export const LEARNING_ROUNDS = 40;

export const LEFT = 20;
export const PITCH = 12;
export const SCENE = { width: 2 * LEFT + ROLL_COUNT * PITCH, height: 300 };
/** Where the rows are, from the top. */
export const TOPS = { rolls: 40, truth: 90, guess: 150, chances: 270 };
export const BAND_HEIGHT = 20;
export const CHANCE_HEIGHT = 60;
export const NAME_RISE = 12;

export const SETTINGS: readonly LabSetting[] = [SEED_SETTING];
