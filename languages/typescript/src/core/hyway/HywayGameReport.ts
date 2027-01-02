import type { HywayProblem } from "./HywayProblem.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";

/**
 * What came of writing a game out: its files and what to warn about, or the problems that kept them
 * from being written.
 */
export interface HywayGameReport {
  readonly files: readonly HywayWrittenFile[];
  readonly problems: readonly HywayProblem[];
  /** What is allowed but seldom meant, as `getHywayWarnings` gives it; none when there are problems. */
  readonly warnings: readonly HywayProblem[];
}
