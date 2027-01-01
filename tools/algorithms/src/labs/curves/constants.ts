import { createPlot } from "../../lab/createPlot.ts";
import type { LabSetting } from "../../lab/LabSetting.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 720, height: 420 };
export const ACROSS = [-1.1, 1.1] as const;
export const PLOT = createPlot({ size: SCENE, across: ACROSS, up: [-1.6, 1.6] });
export const SAMPLE_COUNT = 50;
export const SAMPLE_RADIUS = 5;
/** Places the learnt curve is drawn through. */
export const CURVE_POINTS = 160;
/** How far the samples stray up and down. */
export const STRAY = 0.14;

/** How many steps each method has, and the epochs a step stands for. */
export const STEPS = { powers: 12, tree: 8, boosting: 60, descent: 60, network: 80 };
export const NETWORK_STRIDE = 5;
export const NETWORK = { learningRate: 0.05, batchSize: 5 };
export const NETWORK_LAYERS = [1, 8, 8, 1];
export const RECURRENT = { inputCount: 1, hiddenCount: 5, outputCount: 1 };
export const RECURRENT_TRAINING = { learningRate: 0.05, batchSize: 5 };

const usesChance = ({ method = "" }: LabValues): boolean =>
  ["descent", "network", "recurrent"].includes(method);

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "curve",
    label: "Samples",
    start: "wave",
    choices: [
      ["line", "Along a line"],
      ["wave", "Along a wave"],
      ["stairs", "Along stairs"],
    ],
  },
  {
    kind: "choice",
    id: "ridge",
    label: "Ridge",
    start: "0.001",
    choices: [
      ["0.000001", "hardly any"],
      ["0.001", "a little"],
      ["0.1", "some"],
      ["10", "much"],
    ],
    isUsed: ({ method }) => method === "powers",
  },
  {
    kind: "range",
    id: "rate",
    label: "Learning rate",
    min: 0.02,
    max: 1,
    step: 0.02,
    start: "0.3",
    isUsed: ({ method }) => method === "boosting",
  },
  SEED_SETTING,
  { ...SEED_SETTING, id: "chance", label: "Chance", isUsed: usesChance },
];
