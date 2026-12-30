/** The rows of a grid whose cells are listed row by row, `columnCount` to a row. */
export const getRowMatrix = <T>(matrix: T[], columnCount: number): T[][] => {
  const row = [];
  for (let i = 0; i < matrix.length; i += columnCount) {
    row.push(matrix.slice(i, i + columnCount));
  }
  return row;
};
