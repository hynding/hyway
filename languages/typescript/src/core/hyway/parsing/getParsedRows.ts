const EDGE = /^\s*\||\|\s*$/g;
const SEPARATOR = "|";

/** Reads a table of `| cell | cell |` lines: the cells of each row, its header first. */
export const getParsedRows = (lines: readonly string[]): string[][] =>
  lines.map((line) =>
    line
      .replace(EDGE, "")
      .split(SEPARATOR)
      .map((cell) => cell.trim()),
  );
