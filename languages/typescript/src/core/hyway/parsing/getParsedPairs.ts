import type { HywayExpression } from "../HywayExpression.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParts } from "./getParts.js";

const PAIR = /^(.+?) -> (.+)$/;
const SEPARATOR = /, /g;

/** Reads `name -> value, name -> value`; a bare name is its own value. None for an empty text. */
export function getParsedPairs(text: string): { name: string; value: HywayExpression }[] {
  if (text === "") return [];
  return getParts(text, SEPARATOR).map((pair) => {
    const [name = pair, value = pair] = getCaptures(PAIR, pair) ?? [];
    return { name, value: getParsedExpression(value) };
  });
}
