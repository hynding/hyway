export const getUniqueValueIndicesFromMatrix = <T>(matrix: T[][]): number[][] => {
  const indices: number[][] = [];
  const valueMap = new Map<T, number[][]>();
  matrix.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (!valueMap.has(value)) {
        valueMap.set(value, []);
      }
      valueMap.get(value)?.push([rowIndex, colIndex]);
    });
  });
  valueMap.forEach((positions) => {
    const [only, ...others] = positions;
    if (only !== undefined && others.length === 0) {
      indices.push(only);
    }
  });
  return indices;
};
