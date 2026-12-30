import type { HywaySentence } from "../HywaySentence.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";

const GUARDED = /^(.+?) (when|unless) (.+)$/;

/** A text parted from its trailing `when` or `unless`, null where it has none. */
export function getGuardedText(text: string): { said: string; guard: HywaySentence["guard"] } {
  const [said = text, word, condition = ""] = getCaptures(GUARDED, text) ?? [];
  if (word !== "when" && word !== "unless") return { said, guard: null };
  return { said, guard: { word, condition: getParsedExpression(condition) } };
}
