import type { HywayItem } from "../HywayItem.js";
import { getFound } from "./getFound.js";
import { itemKinds } from "./itemKinds.js";

/**
 * The item a `do` in another item's logic names. Throws a RangeError when there is none, and
 * when it starts a new state: there is one already, which a `do` changes.
 */
export function getDoneItem(items: ReadonlyMap<string, HywayItem>, phrase: string): HywayItem {
  const item = getFound(items.get(phrase), `an item called "${phrase}"`);
  if (itemKinds.isCreation(item.kind)) {
    throw new RangeError(`hyway cannot do "${phrase}" to a state: it starts a new one`);
  }
  return item;
}
