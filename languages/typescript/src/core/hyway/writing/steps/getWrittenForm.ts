import type { HywayGame } from "../HywayGame.js";
import { RustOwnership } from "../RustOwnership.js";
import { typeNames } from "../typeNames.js";
import { getGameScope } from "./getGameScope.js";
import { getWrittenPatterns } from "./getWrittenPatterns.js";
import type { HywayWrittenForm } from "./HywayWrittenForm.js";

/** The kinds whose values a scenario writes as one of their words: a choice and the events. */
const WORD_KINDS = "|!";
const WORD_SEPARATOR = ",";
const PATTERN_SEPARATOR = " ";
const ROW_SEPARATOR = "/";
const ROW = typeNames.toList(typeNames.count);

/**
 * How a scenario writes a value of `type` as text. Choice words and numbers of a list are
 * parted by a comma, rows of counts by a slash, values that follow a pattern by a space. Throws a RangeError for a type
 * that is no choice, no number and not given a pattern by a `where ... written` line.
 */
export function getWrittenForm(game: HywayGame, type: string): HywayWrittenForm {
  const present = typeNames.getPresent(type);
  const base = typeNames.getItem(present);
  const shape = {
    base,
    isList: typeNames.isList(present),
    isOptional: typeNames.isOptional(type),
    isCopied: new RustOwnership(getGameScope(game)).isCopied(base),
  };
  if (getWrittenPatterns(game).has(base)) {
    return { ...shape, kind: "pattern", separator: PATTERN_SEPARATOR };
  }
  if (base === ROW) return { ...shape, kind: "rows", separator: ROW_SEPARATOR };
  if (typeNames.isNumber(base)) return { ...shape, kind: "number", separator: WORD_SEPARATOR };
  if (WORD_KINDS.includes(game.items.get(base)?.kind ?? " ")) {
    return { ...shape, kind: "choice", separator: WORD_SEPARATOR };
  }
  throw new RangeError(`hyway cannot write "${type}" as a scenario writes it yet`);
}
