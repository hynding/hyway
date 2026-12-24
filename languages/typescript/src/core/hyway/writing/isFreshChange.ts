import type { HywayExpression } from "../HywayExpression.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywaySentence } from "../HywaySentence.js";
import { getInnerExpressions } from "./getInnerExpressions.js";

type Items = ReadonlyMap<string, HywayItem>;
type Change = Extract<HywaySentence, { kind: "add" | "set" }>;

/** Every name an expression reads and every phrase it calls. */
const getNames = (expression: HywayExpression): string[] => [
  ...(expression.kind === "name" ? [expression.name] : []),
  ...(expression.kind === "call" ? [expression.phrase] : []),
  ...getInnerExpressions(expression).flatMap(getNames),
];

/** Whether the name is an item with logic of its own, which may read any field of the state. */
const isReadingState = (items: Items, name: string): boolean =>
  (items.get(name)?.sentences.length ?? 0) > 0;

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
  const names = getNames(sentence.value);
  return ![sentence.field, ...names].some(
    (name) => changed.has(name) || (name !== sentence.field && isReadingState(items, name)),
  );
}
