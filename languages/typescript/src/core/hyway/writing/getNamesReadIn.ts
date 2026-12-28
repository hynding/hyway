import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getReadNames } from "./getReadNames.js";

/** Every name the sentences read, in their blocks and guards too. */
export function getNamesReadIn(sentences: readonly HywaySentence[]): string[] {
  return getHeldExpressions(sentences).flatMap(getReadNames);
}
