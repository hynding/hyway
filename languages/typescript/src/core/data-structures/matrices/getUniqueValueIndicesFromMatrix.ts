/** The `[row, column]` of every value that appears exactly once in `matrix`, in first-seen order. */
export const getUniqueValueIndicesFromMatrix = (
  matrix: readonly (readonly unknown[])[],
): number[][] => {
  const positionsByValue = new Map<unknown, number[][]>();
  matrix.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      const positions = positionsByValue.get(value) ?? [];
      positions.push([rowIndex, columnIndex]);
      positionsByValue.set(value, positions);
    });
  });
  return Array.from(positionsByValue.values())
    .filter((positions) => positions.length === 1)
    .flat();
};
