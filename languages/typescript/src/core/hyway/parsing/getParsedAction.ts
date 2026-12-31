import type { HywayAction } from "../HywayAction.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParts } from "./getParts.js";

const ACTION = /^(.+?) with (.+)$/;
const SEPARATOR = /, /g;

/** Reads what a player has the engine do: a phrase, or one with its values (`sort with left`). */
export function getParsedAction(text: string): HywayAction {
  const [phrase = text, inputs = ""] = getCaptures(ACTION, text) ?? [];
  if (inputs === "") return { phrase, inputs: [] };
  return { phrase, inputs: getParts(inputs, SEPARATOR).map(getParsedExpression) };
}
