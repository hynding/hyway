import type { HywayItem } from "../HywayItem.js";
import type { HywayMap } from "./HywayMap.js";

const NAMED: Readonly<Record<string, "function" | "predicate" | "creation">> = {
  "%": "function",
  "?": "predicate",
  "+": "creation",
};

/** The name the map gives the function a game's own item is written as, by the item's kind. */
export function getMappedItemName({ kind, phrase }: HywayItem, { naming }: HywayMap): string {
  return naming[NAMED[kind] ?? "transition"](phrase);
}
