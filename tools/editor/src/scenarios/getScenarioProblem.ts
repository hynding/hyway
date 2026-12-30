import type { HywayProblem, HywayWrittenFile } from "hyway/core";
import type { ScenarioResult } from "./ScenarioResult.ts";

const TITLE = /^Scenario(?: Outline)?: (.*)$/;

const getHywayPath = (path: string): string =>
  path.replace(/^features\/(.*)\/([^/]+)\.feature$/, "$1/hyway/$2.hyway");

/** A failed scenario as a problem of the hyway file that holds it, at the step that failed. */
export function getScenarioProblem(
  { path, name, failure }: ScenarioResult,
  files: readonly HywayWrittenFile[],
): HywayProblem {
  const hywayPath = getHywayPath(path);
  const text = files.find((file) => file.path === hywayPath)?.text ?? "";
  const lines = text.split("\n").map((line) => line.trim());
  const start = lines.findIndex((line) => TITLE.exec(line)?.[1] === name);
  const step = failure === null ? start : lines.indexOf(failure.step, start + 1);
  const line = Math.max(start, step) + 1;
  return {
    path: hywayPath,
    line: line === 0 ? null : line,
    message: `${name}: ${failure?.message ?? ""}`,
  };
}
