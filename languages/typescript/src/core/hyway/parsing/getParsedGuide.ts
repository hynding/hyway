import type { HywayPage } from "../HywayPage.js";
import { getPageRefusal } from "./getPageRefusal.js";
import { getParsedRows } from "./getParsedRows.js";

const COLUMNS = "picture, key, text";

/**
 * Reads the table of a page's guide, a card for each row: a `picture`, the `key` that does something
 * about it and the `text` that says what. Null for no table. Throws a RangeError for one with other
 * columns.
 */
export function getParsedGuide(
  lines: readonly string[],
  guard: NonNullable<HywayPage["guide"]>["guard"],
): HywayPage["guide"] {
  const [header, ...rows] = getParsedRows(lines);
  if (header === undefined) return null;
  if (header.join(", ") !== COLUMNS) throw getPageRefusal(lines[0] ?? "");
  return {
    guard,
    cards: rows.map(([picture = "", key = "", text = ""]) => ({ picture, key, text })),
  };
}
