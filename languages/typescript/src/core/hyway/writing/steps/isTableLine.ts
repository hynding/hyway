import type { HywayStepLine } from "../../HywayStepLine.js";

/** Whether the line reads the table under the step's sentence, which the step then takes. */
export function isTableLine(
  line: HywayStepLine,
): line is Extract<HywayStepLine, { kind: "fill" | "table" }> {
  return line.kind === "fill" || line.kind === "table";
}
