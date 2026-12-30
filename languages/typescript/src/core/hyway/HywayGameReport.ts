import type { HywayProblem } from "./HywayProblem.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";

/** What came of writing a game out: its files, or the problems that kept them from being written. */
export interface HywayGameReport {
  readonly files: readonly HywayWrittenFile[];
  readonly problems: readonly HywayProblem[];
}
