import { getParsedRows } from "../../parsing/getParsedRows.js";
import { isTableRow } from "./isTableRow.js";

/** The values of each row of the table a family of pictures starts with; one with none without. */
export function getPictureRows(lines: readonly string[]): Record<string, string>[] {
  const [names, ...rows] = getParsedRows(lines.filter(isTableRow));
  if (names === undefined) return [{}];
  return rows.map((cells) =>
    Object.fromEntries(names.map((name, index) => [name, cells[index] ?? ""])),
  );
}
