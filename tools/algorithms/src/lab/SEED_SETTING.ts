import type { LabSetting } from "./LabSetting.ts";

const LAST_SEED = 99;

/** Which of the chance-made problems and runs is shown. */
export const SEED_SETTING = {
  kind: "range",
  id: "seed",
  label: "Seed",
  min: 1,
  max: LAST_SEED,
  step: 1,
  start: "1",
} as const satisfies LabSetting;
