import type { LabSetting } from "../../lab/LabSetting.ts";
import { SAMPLE_PATTERNS } from "./SAMPLE_PATTERNS.ts";

/** The setting that picks how samples lie, `start` at first. */
export const getPatternSetting = (start: keyof typeof SAMPLE_PATTERNS): LabSetting => ({
  kind: "choice",
  id: "pattern",
  label: "Samples",
  start,
  choices: Object.entries(SAMPLE_PATTERNS).map(([id, { label }]) => [id, label]),
});
