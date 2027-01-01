import { createPlot } from "../../lab/createPlot.ts";
import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 640, height: 480 };
export const PLOT = createPlot({ size: SCENE, across: [-4, 4], up: [-3, 3] });
export const FIELD = { width: 64, height: 48 };
export const START = [-3, -2];
export const STEPS = 100;
/** Samples that each step draws. */
export const STRIDE = 20;
export const DOT_RADIUS = 2.5;

/** What the weights are made of: a ring, two hills, and a banana. */
export const SHAPES = {
  ring: { radius: 1.8, width: 0.25 },
  hills: {
    middles: [
      [-1.6, -0.8],
      [1.6, 0.9],
    ],
    width: 0.6,
  },
  banana: { width: 1.2, height: 0.4, bend: 0.5 },
} as const;

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "shape",
    label: "Likely places",
    start: "ring",
    choices: [
      ["ring", "A ring"],
      ["hills", "Two hills"],
      ["banana", "A banana"],
    ],
  },
  {
    kind: "range",
    id: "reach",
    label: "Reach of a move",
    min: 0.1,
    max: 3,
    step: 0.1,
    start: "0.6",
  },
  SEED_SETTING,
];
