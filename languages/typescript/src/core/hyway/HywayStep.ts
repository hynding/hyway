import type { HywayStepLine } from "./HywayStepLine.js";

/**
 * One step of a game's `## Steps`: the Gherkin word it starts with, its sentence as written
 * (placeholders as `_name_`), and the lines that say what it means.
 */
export interface HywayStep {
  readonly word: "Given" | "When" | "Then";
  readonly sentence: string;
  readonly lines: readonly HywayStepLine[];
}
