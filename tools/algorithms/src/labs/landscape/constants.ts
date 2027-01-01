import type { LabSetting } from "../../lab/LabSetting.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 640, height: 480 };
/** The cells the heights are drawn in. */
export const FIELD = { width: 64, height: 48 };
export const ACROSS = [-4, 4] as const;
export const UP = [-3, 3] as const;
/** How far apart two points are whose costs tell the slope between them. */
export const SLOPE_REACH = 1e-4;
/** How much one sample's slope differs from the whole, for the stochastic descent. */
export const SAMPLE_TILT = 6;
export const SAMPLE_COUNT = 12;

/** What the landscapes are made of. */
export const SHAPES = {
  bowlSteepness: 3,
  valleyDepth: 4,
  dipDepth: 2,
  dipSpacing: 2,
  waveHeight: 5,
};

/** How many rounds each step stands for, and how many steps there are. */
export const DESCENT_STEPS = 80;
export const ANNEALING_STEPS = 100;
export const ANNEALING_STRIDE = 6;
export const ANNEALING = { startTemperature: 8, coolingRate: 0.985, reach: 0.5 };
export const EVOLUTION_STEPS = 40;
export const EVOLUTION = { populationSize: 30, mutationRate: 0.6, reach: 0.5 };
export const SWARM_STEPS = 50;
export const SWARM = { particleCount: 16 };

const usesSlope = ({ method }: LabValues): boolean =>
  method === "gradient" || method === "stochastic";

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "landscape",
    label: "Landscape",
    start: "valley",
    choices: [
      ["bowl", "Bowl"],
      ["valley", "Bent valley"],
      ["dips", "Many dips"],
    ],
  },
  {
    kind: "range",
    id: "rate",
    label: "Learning rate",
    min: 0.01,
    max: 0.4,
    step: 0.01,
    start: "0.03",
    isUsed: usesSlope,
  },
  {
    kind: "range",
    id: "momentum",
    label: "Momentum",
    min: 0,
    max: 0.9,
    step: 0.1,
    start: "0",
    isUsed: usesSlope,
  },
  { ...SEED_SETTING, isUsed: ({ method }) => method !== "gradient" },
  {
    kind: "drawn",
    id: "from",
    pattern: /^-?\d+(\.\d+)? -?\d+(\.\d+)?$/u,
    start: "-3 2.4",
  },
];
