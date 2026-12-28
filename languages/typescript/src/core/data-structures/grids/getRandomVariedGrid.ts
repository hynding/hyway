import { getRandomItem } from "../arrays/getRandomItem.js";
import type { GridPoint } from "./GridPoint.js";
import type { GridSize } from "./GridSize.js";
import type { VariedGridPlan } from "./VariedGridPlan.js";

/** Whether `kind` at `point` would fill a box that ends there with the cells before it. */
const isCompletingBox = (
  rows: readonly (readonly number[])[],
  { point, kind }: { point: GridPoint; kind: number },
  { width, height }: GridSize,
): boolean => {
  if (point.x + 1 < width || point.y + 1 < height) return false;
  for (let back = 1; back < width * height; back++) {
    const row = rows[point.y - Math.floor(back / width)];
    if (row?.[point.x - (back % width)] !== kind) return false;
  }
  return true;
};

/**
 * A grid of random numbers in which no box of the plan holds one number in every cell, filled
 * row by row. Throws a RangeError when a cell is left with no number to take.
 */
export const getRandomVariedGrid = (
  { size, kinds, boxes }: VariedGridPlan,
  random: () => number,
): number[][] => {
  const allKinds = Array.from({ length: kinds }, (_, kind) => kind);
  const rows: number[][] = [];
  for (let y = 0; y < size.height; y++) {
    const row: number[] = [];
    rows.push(row);
    for (let x = 0; x < size.width; x++) {
      const isTaken = (kind: number): boolean =>
        boxes.some((box) => isCompletingBox(rows, { point: { x, y }, kind }, box));
      const picked = getRandomItem(
        allKinds.filter((kind) => !isTaken(kind)),
        random,
      );
      if (picked === null) throw new RangeError("every kind would fill a box");
      row.push(picked);
    }
  }
  return rows;
};
