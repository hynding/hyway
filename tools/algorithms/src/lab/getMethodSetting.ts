import type { LabMethod } from "./LabMethod.ts";
import type { LabSetting } from "./LabSetting.ts";

/** The setting that picks one of a lab's methods, `start` at first. */
export const getMethodSetting = (
  methods: Readonly<Record<string, LabMethod>>,
  start: string,
): LabSetting => ({
  kind: "choice",
  id: "method",
  label: "Method",
  start,
  choices: Object.entries(methods).map(([id, { label }]) => [id, label]),
});
