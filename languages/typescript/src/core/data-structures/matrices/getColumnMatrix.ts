/** The columns of a grid whose cells are listed row by row, `columnCount` to a row. */
export const getColumnMatrix = <T>(matrix: T[], columnCount: number): T[][] => {
  const column = [];
  for (let i = 0; i < columnCount; i++) {
    column.push(matrix.filter((_, index) => index % columnCount === i));
  }
  return column;
};
