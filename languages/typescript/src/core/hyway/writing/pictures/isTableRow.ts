/** Whether a picture's line is a row of its table, and not one that draws. */
export const isTableRow = (line: string): boolean => line.startsWith("|");
