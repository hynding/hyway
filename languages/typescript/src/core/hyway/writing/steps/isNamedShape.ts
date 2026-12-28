import type { HywayItem } from "../../HywayItem.js";

const TYPE = "@";

/** Whether the item is a shape whose fields a table can name, the game's own or a library's. */
export function isNamedShape(item: HywayItem | undefined): item is HywayItem {
  return item?.kind === TYPE && item.fields.length > 0;
}
