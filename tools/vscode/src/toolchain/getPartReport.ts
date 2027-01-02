import {
  getHywayGameReport,
  getHywayGlossary,
  type HywayProblem,
  type HywayWrittenFile,
} from "hyway/core";
import { readHywayMaps } from "hyway/node";
import { readFiles } from "./readFiles.ts";
import type { PartReport, PlacedProblem, ProjectPart } from "./ToolchainMessage.ts";
import { WRAPPINGS } from "./WRAPPINGS.ts";

const getTexts = (files: readonly HywayWrittenFile[]): string[] => files.map(({ text }) => text);

const getPlacedProblem = (
  problem: HywayProblem,
  files: readonly HywayWrittenFile[],
): PlacedProblem => {
  const text = files.find(({ path }) => path === problem.path)?.text ?? "";
  const line = text.split("\n")[(problem.line ?? 1) - 1] ?? "";
  const end = line.trimEnd().length;
  return { ...problem, start: Math.min(line.length - line.trimStart().length, end), end };
};

/** What the toolchain finds in a game, and what may be written there; wrappings are not checked here. */
export function getPartReport(part: ProjectPart): PartReport {
  const wrappings = getTexts(readFiles(part, WRAPPINGS));
  const { root, folder } = part;
  if (folder === null) {
    return { problems: [], warnings: [], glossary: getHywayGlossary([], wrappings) };
  }
  const files = readFiles(part, `${folder}/hyway`);
  const library = { maps: readHywayMaps(root), wrappings };
  const { problems, warnings } = getHywayGameReport(files, folder, library);
  return {
    problems: problems.map((problem) => getPlacedProblem(problem, files)),
    warnings: warnings.map((warning) => getPlacedProblem(warning, files)),
    glossary: getHywayGlossary(getTexts(files), wrappings),
  };
}
