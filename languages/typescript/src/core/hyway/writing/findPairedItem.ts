import type { HywayExpression } from "../HywayExpression.js";
import type { HywaySentence } from "../HywaySentence.js";
import { findReference } from "./findReference.js";
import type { HywayScope } from "./HywayScope.js";

type Sentence<Kind extends HywaySentence["kind"]> = Extract<HywaySentence, { kind: Kind }>;

/** The wrapping that takes the item at a place of a list. */
const PLACED_ITEM = "required item";
const LENGTH = "length";

/** The name of the list a run goes through, as `0 up to length of list` does; "" for any other. */
const getCountedName = (list: HywayExpression): string => {
  if (list.kind !== "range" || list.from.kind !== "number" || list.from.text !== "0") return "";
  if (list.to.kind !== "call" || list.to.phrase !== LENGTH) return "";
  const [counted] = list.to.inputs;
  return counted?.kind === "name" ? counted.name : "";
};

/** Whether a value is the item at the place called `place` of the list called `list`. */
const isItemAt = (value: HywayExpression, list: string, place: string): boolean => {
  if (value.kind !== "call" || value.phrase !== PLACED_ITEM) return false;
  const names = value.inputs.map((input) => (input.kind === "name" ? input.name : ""));
  return names[0] === list && names[1] === place;
};

/**
 * The `let` at the top of a block that names the item at each place of a list, where the block
 * goes through the places of that same list: the places and the items are then gone through
 * together. Null for any other block, and for a list of the state, which the block may change.
 */
export function findPairedItem(
  scope: HywayScope,
  { name, list, sentences }: Sentence<"each">,
): Sentence<"let"> | null {
  const [first] = sentences;
  const counted = getCountedName(list);
  if (first?.kind !== "let" || counted === "" || !isItemAt(first.value, counted, name)) return null;
  const owner = findReference(scope, counted)?.owner;
  return owner === "local" || owner === "input" ? first : null;
}
