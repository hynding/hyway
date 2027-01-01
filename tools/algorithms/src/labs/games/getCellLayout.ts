import type { Vector } from "hyway/core";
import { MARGIN, SCENE } from "./constants.ts";
import type { GameBoard } from "./GameBoard.ts";

/** Where the cells of a board are in the scene. */
interface CellLayout {
  readonly cellSize: number;
  /** The middle of a cell. */
  readonly getMiddle: (cell: number) => Vector;
  /** The cell at a place, or null beside the board. */
  readonly findCell: (place: Vector) => number | null;
}

/** Puts a board in the middle of the scene, as large as it fits. */
export const getCellLayout = ({ width, height }: GameBoard): CellLayout => {
  const cellSize = Math.min(
    (SCENE.width - 2 * MARGIN) / width,
    (SCENE.height - 2 * MARGIN) / height,
  );
  const left = (SCENE.width - width * cellSize) / 2;
  const top = (SCENE.height - height * cellSize) / 2;
  return {
    cellSize,
    getMiddle: (cell) => ({
      x: left + ((cell % width) + 1 / 2) * cellSize,
      y: top + (Math.floor(cell / width) + 1 / 2) * cellSize,
    }),
    findCell: ({ x, y }) => {
      const column = Math.floor((x - left) / cellSize);
      const row = Math.floor((y - top) / cellSize);
      const isOnBoard = column >= 0 && column < width && row >= 0 && row < height;
      return isOnBoard ? row * width + column : null;
    },
  };
};
