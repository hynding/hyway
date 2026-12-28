import type { HywayItem } from "../../HywayItem.js";

const TYPE = "@";

/** Whether the item is a shape of the game's own, not one it takes from a library. */
export function isGameShape(item: HywayItem | undefined): item is HywayItem {
  return item?.kind === TYPE && Object.keys(item.wraps).length === 0;
}
