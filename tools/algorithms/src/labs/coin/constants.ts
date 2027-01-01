import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

/** The explanations: a coin that shows heads in 0%, 5%, 10% ... of throws. */
export const SHARES = Array.from({ length: 21 }, (_, index) => index / 20);
export const THROWS = 80;

export const SCENE = { width: 720, height: 380 };
export const MARGIN = 30;
export const BASE = 330;
export const PLOT_HEIGHT = 290;
/** How high a bar is beside the most likely explanation's. */
export const BAR_GAP = 2;

/** What may be taken to be likely before the first throw. */
export const PRIORS: Readonly<Record<string, (share: number) => number>> = {
  open: () => 1,
  fair: (share) => Math.exp(-(((share - 0.5) / 0.1) ** 2) / 2),
  bent: (share) => (share === 0 || share === 1 ? 5 : 1),
};

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "heads",
    label: "Heads, in truth, in %",
    min: 0,
    max: 100,
    step: 5,
    start: "65",
  },
  {
    kind: "choice",
    id: "prior",
    label: "Before the first throw",
    start: "open",
    choices: [
      ["open", "anything is as likely"],
      ["fair", "coins are mostly fair"],
      ["bent", "it may be a trick coin"],
    ],
  },
  SEED_SETTING,
];
