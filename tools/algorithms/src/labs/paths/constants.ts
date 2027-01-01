import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const GRID = { width: 24, height: 14 };
export const CELL = 30;
export const SCENE = { width: GRID.width * CELL, height: GRID.height * CELL };
export const START = { x: 1, y: 7 };
export const GOAL = { x: 22, y: 7 };
/** What a step costs on dry ground and in mud. */
export const GROUND_COST = 1;
export const MUD_COST = 4;
export const MUD_SHARE = 0.2;
/** What a deepening search may look at in all before it gives up. */
export const MAX_VISITS = 20000;
/** The most steps a run has, however many cells were looked at. */
export const MAX_STEPS = 200;
export const MARGIN = 3;

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "beam",
    label: "Beam width",
    min: 1,
    max: 12,
    step: 1,
    start: "3",
    isUsed: ({ method }) => method === "beam",
  },
  { kind: "range", id: "walls", label: "Walls %", min: 0, max: 40, step: 5, start: "20" },
  SEED_SETTING,
  { kind: "drawn", id: "changed", pattern: /^[\d ]*$/u, start: "" },
];
