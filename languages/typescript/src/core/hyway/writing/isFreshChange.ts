import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getReadNames } from "./getReadNames.js";
import { isWrittenItem } from "./isWrittenItem.js";

type Items = ReadonlyMap<string, HywayItem>;
type Change = Extract<HywaySentence, { kind: "add" | "set" }>;

/** Whether the name is an item with logic of its own, which may read any field of the state. */
const isReadingState = (items: Items, name: string): boolean => {
  const item = items.get(name);
  return item !== undefined && isWrittenItem(item);
};

/**
 * Whether the sentence is an unguarded `add` or `set` that gives the same whether the
 * fields in `changed` have been changed or not: it changes none of them again and reads
 * none of them, by name or through one of the game's items.
 */
export function isFreshChange(
  items: Items,
  sentence: HywaySentence,
  changed: ReadonlySet<string>,
): sentence is Change {
  if ((sentence.kind !== "add" && sentence.kind !== "set") || sentence.guard !== null) return false;
  if (changed.size === 0) return true;
  const names = getReadNames(sentence.value);
  return ![sentence.field, ...names].some(
    (name) => changed.has(name) || (name !== sentence.field && isReadingState(items, name)),
  );
}
