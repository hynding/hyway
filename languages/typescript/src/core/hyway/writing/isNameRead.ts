import type { HywaySentence } from "../HywaySentence.js";
import { getHeldExpressions } from "./getHeldExpressions.js";
import { getReadNames } from "./getReadNames.js";

/** Whether any of the sentences, or one inside their blocks, reads the name. */
export function isNameRead(sentences: readonly HywaySentence[], name: string): boolean {
  return getHeldExpressions(sentences).some((held) => getReadNames(held).includes(name));
}
