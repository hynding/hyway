import type { HywayItem } from "../HywayItem.js";
import { getAllSentences } from "./getAllSentences.js";

type Items = ReadonlyMap<string, HywayItem>;

const isReporting = (items: Items, phrase: string, seen: ReadonlySet<string>): boolean => {
  const item = items.get(phrase);
  if (item === undefined || seen.has(phrase)) return false;
  const inside = new Set([...seen, phrase]);
  return getAllSentences(item.sentences).some(
    (sentence) =>
      sentence.kind === "emit" ||
      (sentence.kind === "do" && isReporting(items, sentence.phrase, inside)),
  );
};

/** Whether the item called `phrase` reports events: it emits one, or does an item that does. */
export function isEventful(items: Items, phrase: string): boolean {
  return isReporting(items, phrase, new Set());
}
