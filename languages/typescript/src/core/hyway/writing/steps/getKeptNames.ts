import type { HywayStepLine } from "../../HywayStepLine.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import type { HywayKeptName } from "./HywayKeptName.js";

const getKept = (game: HywayGame, line: HywayStepLine): HywayKeptName[] => {
  if (line.kind === "each") return line.lines.flatMap((inner) => getKept(game, inner));
  if (line.kind !== "sentence" || line.sentence.kind !== "let") return [];
  const { name, value } = line.sentence;
  const { state, options, items, names } = game;
  const scope = { item: state, state, options, items, names, locals: new Map<string, string>() };
  const phrase = value.kind === "call" ? value.phrase : "";
  return [{ name, type: getTypeOf(scope, value), phrase }];
};

/**
 * The names the game's steps keep in the world, each once, in the order the steps first
 * introduce them with `let`.
 */
export function getKeptNames(game: HywayGame): HywayKeptName[] {
  const kept = game.file.steps.flatMap((step) => step.lines.flatMap((line) => getKept(game, line)));
  return kept.filter(
    (candidate, index) => kept.findIndex(({ name }) => name === candidate.name) === index,
  );
}
