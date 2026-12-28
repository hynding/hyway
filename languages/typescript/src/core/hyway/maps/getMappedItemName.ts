import type { HywayItem } from "../HywayItem.js";
import type { HywayMap } from "./HywayMap.js";

const PREDICATE = "?";
const NAMED: Readonly<Record<string, "function" | "creation">> = {
  "%": "function",
  "+": "creation",
};
/** How a question starts unless its phrase does already: `can move`, `has changed`. */
const IS = "is";
const ASKED = /^(can|has) (.+)$/;

/** A question's name; the `is` a map starts it with gives way to a `can` or `has` of its own. */
const getQuestionName = (phrase: string, getName: (phrase: string) => string): string => {
  const [, word = "", rest = ""] = ASKED.exec(phrase) ?? [];
  const name = word === "" ? "" : getName(rest);
  return name.startsWith(IS) ? `${word}${name.slice(IS.length)}` : getName(phrase);
};

/** The name the map gives the function a game's own item is written as, by the item's kind. */
export function getMappedItemName({ kind, phrase }: HywayItem, { naming }: HywayMap): string {
  if (kind === PREDICATE) return getQuestionName(phrase, naming.predicate);
  return naming[NAMED[kind] ?? "transition"](phrase);
}
