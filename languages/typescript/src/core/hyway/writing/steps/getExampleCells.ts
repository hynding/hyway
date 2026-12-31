/** What stands between two bars of a row, in which `\|` is a bar. */
const CELL = /\|((?:[^|\\]|\\.?)*)(?=\|)/g;
const ESCAPED = /\\([|\\n])/g;

/** The cells of a row of a scenario's table, as Gherkin reads them: `\|`, `\\` and `\n` are escapes. */
export const getExampleCells = (row: string): string[] =>
  [...row.matchAll(CELL)].map(([, cell = ""]) =>
    cell.trim().replace(ESCAPED, (_, character: string) => (character === "n" ? "\n" : character)),
  );
