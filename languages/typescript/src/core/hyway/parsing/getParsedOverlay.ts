import type { HywayPage } from "../HywayPage.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedExpression } from "./getParsedExpression.js";
import { getParsedRows } from "./getParsedRows.js";
import { getTextParts } from "./getTextParts.js";

type Row = NonNullable<HywayPage["overlay"]>["rows"][number];

/** What the columns after the first may be called. */
const COLUMNS: ReadonlySet<string> = new Set(["picture, text", "picture, text, button"]);
const BUTTON = /^([^:]+): +(.+)$/;

const getRefusal = (line: string): RangeError =>
  new RangeError(`hyway cannot read "${line}" in a page`);

/** `Label: what it does`, or null for an empty cell. */
const getButton = (cell: string): Row["button"] => {
  if (cell === "") return null;
  const [name, action] = getCaptures(BUTTON, cell) ?? [];
  if (name === undefined || action === undefined) throw getRefusal(cell);
  return { name, action };
};

const getRow = ([word = "", picture = "", text = "", button = ""]: readonly string[]): Row => ({
  word,
  picture,
  text: { kind: "text", parts: getTextParts(text, getParsedExpression) },
  button: getButton(button),
});

/**
 * Reads the table of what covers a page's board: a word of a choice, whose name heads the first
 * column, then the picture and the text it is covered with and, in a table with a fourth column,
 * the button under them. Null for no table. Throws a RangeError for one with other columns.
 */
export function getParsedOverlay(lines: readonly string[]): HywayPage["overlay"] {
  const [header, ...rows] = getParsedRows(lines);
  if (header === undefined) return null;
  const [field = "", ...columns] = header;
  if (!COLUMNS.has(columns.join(", "))) throw getRefusal(lines[0] ?? "");
  return { field, rows: rows.map(getRow) };
}
