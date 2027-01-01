import type { LabSetting } from "../../lab/LabSetting.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const MAX_GROUPS = 6;
/** Samples strewn all over, which belong to no group. */
export const STREWN_COUNT = 8;
/** The fewest samples of a group that is worth a colour while clusters are still being merged. */
export const LEAST_GROUP = 4;

/** How many steps each method has. */
export const STEPS = { means: 15, mixture: 40, density: 30, map: 40, isolation: 50 };
/** How much further samples may be apart at each step, in density clustering. */
export const RADIUS_STRIDE = 0.01;
export const MAP = { spreadFactor: 0.9 };
export const FIELD = { width: 64, height: 48 };

const asksCount = ({ method = "" }: LabValues): boolean =>
  ["means", "mixture", "merges"].includes(method);

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "range",
    id: "groups",
    label: "Groups",
    min: 1,
    max: MAX_GROUPS,
    step: 1,
    start: "3",
    isUsed: asksCount,
  },
  {
    kind: "choice",
    id: "linkage",
    label: "Distance between clusters",
    start: "average",
    choices: [
      ["single", "of their nearest samples"],
      ["average", "of their samples on average"],
      ["complete", "of their furthest samples"],
    ],
    isUsed: ({ method }) => method === "merges",
  },
  {
    kind: "range",
    id: "core",
    label: "Samples that make a place dense",
    min: 2,
    max: 10,
    step: 1,
    start: "5",
    isUsed: ({ method }) => method === "density",
  },
  SEED_SETTING,
  {
    ...SEED_SETTING,
    id: "chance",
    label: "Chance",
    isUsed: ({ method }) => method !== "merges" && method !== "density",
  },
];
