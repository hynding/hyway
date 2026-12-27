import { readFileSync } from "fs";
import { join } from "path";
import { getHywayWrappingProblems } from "../../core/hyway/getHywayWrappingProblems.js";
import { findExportSource } from "./findExportSource.js";
import { getHywayFileNames } from "./getHywayFileNames.js";
import type { HywayCommandResult } from "./HywayCommandResult.js";
import { readHywayMaps } from "./readHywayMaps.js";

const WRAPPINGS = "languages/hyway";

/**
 * Checks every wrapping of the project at `root` against the library exports it names: a line
 * for each place where the two part ways, then how many wrappings have none. Fails when any
 * has one. Throws a RangeError for a language's map that is not there or that hyway cannot
 * use, and a YamlError for a map or fields that are not YAML.
 */
export function getHywayCheckResult(root: string): HywayCommandResult {
  const folder = join(root, WRAPPINGS);
  const names = getHywayFileNames(folder);
  const problems = getHywayWrappingProblems(
    names.map((name) => readFileSync(join(folder, name), "utf8")),
    readHywayMaps(root),
    (language, module, name) => findExportSource(root, { language, module, name }),
  );
  const lines = problems.flatMap((found, index) =>
    found.map((problem) => `${WRAPPINGS}/${names[index] ?? ""}: ${problem}`),
  );
  const matching = problems.filter((found) => found.length === 0).length;
  const summary = `${WRAPPINGS}: ${matching} of ${names.length} wrappings match their exports`;
  return { lines: [...lines, summary], exitCode: lines.length === 0 ? 0 : 1 };
}
