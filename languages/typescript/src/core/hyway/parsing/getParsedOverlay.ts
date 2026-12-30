import type { HywayExpression } from "../HywayExpression.js";
import type { HywayPage } from "../HywayPage.js";
import { getCaptures } from "./getCaptures.js";
import { getPageRefusal } from "./getPageRefusal.js";
import { getParsedAction } from "./getParsedAction.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedRows } from "./getParsedRows.js";
import { getTextParts } from "./getTextParts.js";

type Row = NonNullable<HywayPage["overlay"]>["rows"][number];

/** What the columns after the first may be called; every table has the text. */
const COLUMNS: ReadonlySet<string> = new Set(["picture", "text", "detail", "button"]);
const TEXT = "text";
const BUTTON = /^([^:]+): +(.+)$/;

/** `Label: what it does`, or null for an empty cell. */
const getButton = (cell: string): Row["button"] => {
  if (cell === "") return null;
  const [name, action] = getCaptures(BUTTON, cell) ?? [];
  if (name === undefined || action === undefined) throw getPageRefusal(cell);
  return { name, action: getParsedAction(action) };
};

const getText = (cell: string): HywayExpression => ({
  kind: "text",
  parts: getTextParts(cell, getParsedExpression),
});

const getRow = ([word = "", ...cells]: readonly string[], columns: readonly string[]): Row => {
  const getCell = (column: string): string => cells[columns.indexOf(column)] ?? "";
  const detail = getCell("detail");
  return {
    word,
    picture: getCell("picture"),
    text: getText(getCell(TEXT)),
    detail: detail === "" ? null : getText(detail),
    button: getButton(getCell("button")),
  };
};

/**
 * Reads the table of what covers a page's board: a word of a choice, whose name heads the first
 * column, then the `text` it is covered with and, in a table with columns called so, the
 * `picture` over it and the `detail` and the `button` under it. `guard` is what the overlay waits
 * for beside. Null for no table. Throws a RangeError for one with other columns.
 */
export function getParsedOverlay(
  lines: readonly string[],
  guard: NonNullable<HywayPage["overlay"]>["guard"],
): HywayPage["overlay"] {
  const [header, ...rows] = getParsedRows(lines);
  if (header === undefined) return null;
  const [field = "", ...columns] = header;
  const isKnown = columns.includes(TEXT) && columns.every((column) => COLUMNS.has(column));
  if (!isKnown) throw getPageRefusal(lines[0] ?? "");
  return { field, guard, rows: rows.map((row) => getRow(row, columns)) };
}
