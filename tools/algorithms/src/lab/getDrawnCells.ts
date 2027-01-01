/** The letter of each cell of a picture that is written in rows of letters, row by row. */
export const getDrawnCells = (rows: readonly string[]): string[] => Array.from(rows.join(""));
