import type { HywayStepLine } from "../../HywayStepLine.js";
import type { HywayGame } from "../HywayGame.js";
import { typeNames } from "../typeNames.js";

const getPairs = (line: HywayStepLine): [string, string][] => {
  if (line.kind === "each") return line.lines.flatMap(getPairs);
  const isPatterned = line.kind === "written" && line.pattern !== "";
  return isPatterned ? [[typeNames.getItem(line.type), line.pattern]] : [];
};

/**
 * How the game's steps say one value of a type is written in a scenario, by type: the
 * pattern of each `where ... written "<pattern>"` line (`x,y` for a grid point).
 */
export function getWrittenPatterns(game: HywayGame): Map<string, string> {
  return new Map(game.file.steps.flatMap((step) => step.lines.flatMap(getPairs)));
}
