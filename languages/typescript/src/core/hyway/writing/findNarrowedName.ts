import type { HywaySentence } from "../HywaySentence.js";
import { findRequiredName } from "./findRequiredName.js";
import type { HywayScope } from "./HywayScope.js";
import { typeNames } from "./typeNames.js";

/**
 * The name a sentence proves is there from then on: it leaves the item when the name is
 * nothing, and the name is one a sentence introduced and may be nothing. Null for any other
 * sentence.
 */
export function findNarrowedName(scope: HywayScope, sentence: HywaySentence): string | null {
  const name = findRequiredName(sentence);
  const type = scope.locals.get(name ?? "") ?? "";
  return typeNames.isOptional(type) ? name : null;
}
