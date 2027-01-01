import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 720, height: 480 };
export const MARGIN = 30;
export const PLACE_RADIUS = 6;

export const COLONY_STEPS = 40;
/** Rounds of annealing and of evolution that each step stands for, and how many steps there are. */
export const ANNEALING_STEPS = 100;
export const ANNEALING_STRIDE = 80;
export const ANNEALING = { startTemperature: 120, coolingRate: 0.9993 };
export const EVOLUTION_STEPS = 80;
export const EVOLUTION_STRIDE = 4;
export const EVOLUTION = { populationSize: 50, mutationRate: 0.4 };

export const SETTINGS: readonly LabSetting[] = [
  { kind: "range", id: "places", label: "Places", min: 4, max: 40, step: 1, start: "22" },
  SEED_SETTING,
  { kind: "drawn", id: "added", pattern: /^(\d+ \d+( \d+ \d+)*)?$/u, start: "" },
];
