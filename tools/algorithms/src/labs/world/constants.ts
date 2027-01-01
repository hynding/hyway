import type { GridSize } from "hyway/core";
import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

/** The world: `S` where each episode starts, `G` the goal, `x` a pit, `#` a wall. */
export const WORLD_ROWS = [".......G", ".##.x...", ".#..x.#.", "........", "S..xx..."];
export const GRID: GridSize = { width: 8, height: 5 };
export const CELL = 84;
export const SCENE = { width: GRID.width * CELL, height: GRID.height * CELL };

/** What it is worth to reach the goal, to fall into a pit, and to take a step. */
export const GOAL_REWARD = 10;
export const PIT_REWARD = -10;
export const STEP_REWARD = -0.2;

export const DISCOUNT = 0.95;
/** Steps after which an episode is given up. */
export const MAX_EPISODE_STEPS = 100;
/** Rounds in which the worth of a way to act is worked out, for the findings. */
export const JUDGING_ROUNDS = 200;

export const VALUE_STEPS = 25;
export const EPISODE_STEPS = 60;
export const EPISODE_STRIDE = 40;
export const Q_LEARNING_RATE = 0.2;
export const POLICY_LEARNING_RATE = 0.02;
export const ACTOR_LEARNING_RATE = 0.1;
export const CRITIC_LEARNING_RATE = 0.2;

export const SETTINGS: readonly LabSetting[] = [
  { kind: "range", id: "slip", label: "Slips aside in %", min: 0, max: 40, step: 5, start: "10" },
  {
    kind: "range",
    id: "curiosity",
    label: "Tries something else in %",
    min: 0,
    max: 50,
    step: 5,
    start: "30",
    isUsed: ({ method }) => method === "q-learning",
  },
  { ...SEED_SETTING, isUsed: ({ method }) => method !== "value-iteration" },
  { kind: "drawn", id: "changed", pattern: /^[\d ]*$/u, start: "" },
];
