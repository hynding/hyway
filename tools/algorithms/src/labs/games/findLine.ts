import type { GameBoard } from "./GameBoard.ts";

/** Across, down, and the two ways aslant. */
const WAYS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
  { x: 1, y: -1 },
] as const;

/** The cells from `cell` on along a way that hold the same piece as it, itself left out. */
const getRun = (
  { width, height }: GameBoard,
  cells: readonly number[],
  { cell, x, y }: { cell: number; x: number; y: number },
): number[] => {
  const run: number[] = [];
  let column = (cell % width) + x;
  let row = Math.floor(cell / width) + y;
  while (column >= 0 && column < width && row >= 0 && row < height) {
    const next = row * width + column;
    if (cells[next] !== cells[cell]) break;
    run.push(next);
    column += x;
    row += y;
  }
  return run;
};

/** The line that the piece in `cell` makes, or null when it makes none. */
export const findLine = (
  board: GameBoard,
  cells: readonly number[],
  cell: number,
): number[] | null => {
  for (const { x, y } of WAYS) {
    const line = [
      ...getRun(board, cells, { cell, x: -x, y: -y }).reverse(),
      cell,
      ...getRun(board, cells, { cell, x, y }),
    ];
    if (line.length >= board.lineLength) return line;
  }
  return null;
};
