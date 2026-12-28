import type { HywayStep } from "../../HywayStep.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayScope } from "../HywayScope.js";
import { getStepsScope } from "./getStepsScope.js";
import type { HywayKeptName } from "./HywayKeptName.js";
import { isReadingWorld } from "./isReadingWorld.js";

/** The names a line keeps. The scope takes each name it introduces, for the lines after it. */
const getKept = (scope: HywayScope, line: HywayStepLine): HywayKeptName[] => {
  if (line.kind === "each") return line.lines.flatMap((inner) => getKept(scope, inner));
  if (line.kind === "table") scope.locals.set(line.name, line.type);
  if (line.kind !== "sentence" || line.sentence.kind !== "let") return [];
  const { name, value } = line.sentence;
  const phrase = value.kind === "call" ? value.phrase : "";
  const type = getTypeOf(scope, value);
  scope.locals.set(name, type);
  return [{ name, type, phrase }];
};

/** The names a step keeps. The name of its table is gone after it. */
const getStepKept = (scope: HywayScope, { lines }: HywayStep): HywayKeptName[] => {
  const kept = lines.flatMap((line) => getKept(scope, line));
  for (const line of lines) if (line.kind === "table") scope.locals.delete(line.name);
  return kept;
};

/**
 * The names the game's steps keep in the world, each once, in the order the steps first
 * introduce them with `let`. A name no other step reads is a variable of its own step.
 */
export function getKeptNames(game: HywayGame): HywayKeptName[] {
  const scope = getStepsScope(game);
  const kept = game.file.steps.flatMap((step) => getStepKept(scope, step));
  return kept.filter(
    (candidate, index) =>
      kept.findIndex(({ name }) => name === candidate.name) === index &&
      game.file.steps.some((step) => isReadingWorld(step, candidate.name)),
  );
}
