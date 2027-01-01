import type { LabSetting } from "../../lab/LabSetting.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";

export const SCENE = { width: 720, height: 360 };
export const MARGIN = 20;

export const SETTINGS: readonly LabSetting[] = [
  { kind: "range", id: "count", label: "Numbers", min: 4, max: 96, step: 4, start: "48" },
  SEED_SETTING,
];
