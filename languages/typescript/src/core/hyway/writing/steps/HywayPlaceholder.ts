import type { HywayPlaceholderSource } from "./HywayPlaceholderSource.js";

/**
 * One placeholder of a step: its name, its hyway type, where the step's lines fix that
 * type, and how the step's code takes it. A number or a text is taken as it is (`plain`);
 * anything else is written in the scenario as text, which the code either reads into a
 * value before it runs (`read`) or compares with a value written the same way (`compared`).
 */
export interface HywayPlaceholder {
  readonly name: string;
  readonly type: string;
  readonly source: HywayPlaceholderSource;
  readonly use: "plain" | "read" | "compared";
}
