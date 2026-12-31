import type { HywaySentence } from "../HywaySentence.js";
import { findReference } from "./findReference.js";
import { findRequiredName } from "./findRequiredName.js";
import type { HywayScope } from "./HywayScope.js";
import { itemKinds } from "./itemKinds.js";
import { typeNames } from "./typeNames.js";

/**
 * The field of the state a sentence proves is there from then on, for a language that does not
 * see that by itself: it leaves the item when the field is nothing. Only in an item that leaves
 * the state as it is, since a transition may change the field afterwards. Null for any other
 * sentence.
 */
export function findNarrowedField(scope: HywayScope, sentence: HywaySentence): string | null {
  if (itemKinds.isStateful(scope.item.kind)) return null;
  const name = findRequiredName(sentence);
  const reference = findReference(scope, name ?? "");
  return reference?.owner === "state" && typeNames.isOptional(reference.type) ? name : null;
}
