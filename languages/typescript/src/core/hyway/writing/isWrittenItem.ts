import type { HywayItem } from "../HywayItem.js";

/**
 * Whether the item is one of the game's own that is written as a function. A wrapping is not,
 * even one that says what its export refuses.
 */
export function isWrittenItem(item: HywayItem): boolean {
  return item.sentences.length > 0 && Object.keys(item.wraps).length === 0;
}
