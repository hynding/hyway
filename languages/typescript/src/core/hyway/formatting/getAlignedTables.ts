import { getParsedRows } from "../parsing/getParsedRows.js";
import type { HywayLine } from "./HywayLine.js";

const ROW = /^\|.*\|$/;

const isRow = ({ text, inner }: HywayLine): boolean => inner.length === 0 && ROW.test(text);

/** How many characters a cell has, one that takes two code units counted once. */
const getWidth = (cell: string): number => Array.from(cell).length;

/** The rows of one table with their cells padded; as they are when they differ in how many they have. */
const getAlignedRows = (rows: readonly HywayLine[]): readonly HywayLine[] => {
  const cells = getParsedRows(rows.map(({ text }) => text));
  const [header = []] = cells;
  if (cells.some((row) => row.length !== header.length)) return rows;
  const widths = header.map((_, column) =>
    Math.max(...cells.map((row) => getWidth(row[column] ?? ""))),
  );
  return cells.map((row) => {
    const padded = widths.map((width, column) => {
      const cell = row[column] ?? "";
      return `${cell}${" ".repeat(width - getWidth(cell))}`;
    });
    return { text: `| ${padded.join(" | ")} |`, inner: [] };
  });
};

/** The lines of a tree with the bars of each table, at any level, under one another. */
export function getAlignedTables(lines: readonly HywayLine[]): HywayLine[] {
  const aligned: HywayLine[] = [];
  let index = 0;
  while (index < lines.length) {
    const rest = lines.slice(index);
    const end = rest.findIndex((line) => !isRow(line));
    const rows = end < 0 ? rest : rest.slice(0, end);
    aligned.push(...getAlignedRows(rows));
    const next = rest[rows.length];
    if (next !== undefined) aligned.push({ ...next, inner: getAlignedTables(next.inner) });
    index += rows.length + 1;
  }
  return aligned;
}
