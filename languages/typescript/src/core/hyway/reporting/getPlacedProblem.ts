import type { HywayProblem } from "../HywayProblem.js";
import type { HywayWrittenFile } from "../HywayWrittenFile.js";
import { findQuotedLine } from "./findQuotedLine.js";

/**
 * A problem of a whole game at the line its message quotes, looked for in each of the `files` in
 * turn. One that quotes nothing they hold is put in the first file, at no line.
 */
export function getPlacedProblem(
  message: string,
  files: readonly HywayWrittenFile[],
): HywayProblem {
  for (const { path, text } of files) {
    const index = findQuotedLine(message, text.split("\n"));
    if (index !== null) return { path, line: index + 1, message };
  }
  return { path: files[0]?.path ?? "", line: null, message };
}
