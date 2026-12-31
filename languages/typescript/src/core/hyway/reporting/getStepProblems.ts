import { getParsedHyway } from "../getParsedHyway.js";
import type { HywayProblem } from "../HywayProblem.js";
import type { HywaySources } from "../HywaySources.js";
import type { HywayWrittenFile } from "../HywayWrittenFile.js";
import { getGame } from "../writing/getGame.js";
import type { HywayGame } from "../writing/HywayGame.js";
import { getUnknownSteps } from "../writing/steps/getUnknownSteps.js";
import { findThrownProblem } from "./findThrownProblem.js";

const getFileProblems = (game: HywayGame, { path, text }: HywayWrittenFile): HywayProblem[] => {
  const steps = getUnknownSteps(game, [getParsedHyway(text)]);
  const messages = new Map(steps.map(({ line, message }) => [line, message]));
  return text.split("\n").flatMap((line, index) => {
    const message = messages.get(line.trim());
    return message === undefined ? [] : [{ path, line: index + 1, message }];
  });
};

/**
 * Each step of the scenarios in the game's topic `files` that has no meaning, at its line. None
 * when the game itself, or the meaning of one of its steps, cannot be worked out.
 */
export function getStepProblems(
  files: readonly HywayWrittenFile[],
  sources: HywaySources,
): HywayProblem[] {
  const getProblems = (): HywayProblem[] => {
    const game = getGame(sources, "typescript");
    return files.flatMap((file) => getFileProblems(game, file));
  };
  return findThrownProblem(getProblems) === null ? getProblems() : [];
}
