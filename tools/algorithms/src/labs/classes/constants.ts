import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

/** Each so manieth sample is held back to test on; 5, so that all labels have their share of them. */
export const HELD_BACK_EVERY = 5;
/** The cells the answers are drawn in. */
export const FIELD = { width: 64, height: 48 };

/** How many steps each method has, and the rounds a step stands for. */
export const STEPS = {
  logistic: 40,
  tree: 8,
  forest: 30,
  vectors: 60,
  neighbours: 15,
  boosting: 40,
  network: 60,
  prototypes: 30,
};
export const LOGISTIC_STRIDE = 4;
export const VECTOR_STRIDE = 4;
export const NETWORK_STRIDE = 4;
export const RADIAL_WIDTH = 0.35;
export const VECTOR_PENALTY = 10;
export const PROTOTYPES_PER_LABEL = 4;
export const NETWORK = { learningRate: 0.3, batchSize: 4 };

const usesChance = (method = ""): boolean => ["forest", "network", "prototypes"].includes(method);

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "neurons",
    label: "Neurons in each of two layers",
    min: 1,
    max: 10,
    step: 1,
    start: "6",
    isUsed: ({ method }) => method === "network",
  },
  SEED_SETTING,
  {
    ...SEED_SETTING,
    id: "chance",
    label: "Chance",
    isUsed: ({ method }) => usesChance(method),
  },
  {
    kind: "choice",
    id: "label",
    label: "A press adds",
    start: "0",
    choices: [
      ["0", "a blue sample"],
      ["1", "an orange sample"],
      ["2", "a green sample"],
    ],
  },
  {
    kind: "drawn",
    id: "added",
    pattern: /^(-?\d+\.\d+ -?\d+\.\d+ [012]( |$))*$/u,
    start: "",
  },
];
