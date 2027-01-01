import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 720, height: 420 };
export const STEP_COUNT = 120;
/** The way that is really taken: a figure of eight, lying down. */
export const WAY = { across: 280, up: 130, turns: 0.9 };
/** How unsure the first guess is, of the place and of the speed. */
export const FIRST_DOUBT = { place: 10_000, speed: 400 };
/** The steps at which nothing is measured, when the view is blocked. */
export const BLOCKED = { from: 62, to: 74 };
export const DOT_RADIUS = 4;

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "noise",
    label: "Measured off by",
    min: 2,
    max: 50,
    step: 2,
    start: "22",
  },
  {
    kind: "range",
    id: "turning",
    label: "Turns it expects",
    min: 0.5,
    max: 10,
    step: 0.5,
    start: "2.5",
  },
  {
    kind: "choice",
    id: "view",
    label: "View",
    start: "blocked",
    choices: [
      ["blocked", "blocked for a while"],
      ["clear", "clear all the time"],
    ],
  },
  SEED_SETTING,
];
