import { type AdversarialRules, getSortedItems } from "hyway/core";
import { findLine } from "./findLine.ts";
import type { GameBoard } from "./GameBoard.ts";
import type { GamePosition } from "./GamePosition.ts";

/** The rules of a board, and how many positions have been asked for since they were made. */
interface CountedRules {
  readonly rules: AdversarialRules<GamePosition, number>;
  readonly getLookCount: () => number;
}

/** The rules of a game on a board, as the searches ask for them. A move is the cell it fills. */
export const createGameRules = (board: GameBoard): CountedRules => {
  const { width, height, falls } = board;
  const all = Array.from({ length: width * height }, (_, cell) => cell);
  // Cells near the middle first: they are in the most lines, so they are often the better moves.
  const ordered = getSortedItems(all, (cell) =>
    Math.hypot((cell % width) - (width - 1) / 2, Math.floor(cell / width) - (height - 1) / 2),
  );
  let lookCount = 0;
  const canFill = (cells: readonly number[], cell: number): boolean => {
    if (cells[cell] !== 0) return false;
    const below = cell + width;
    return falls === "stay" || below >= cells.length || cells[below] !== 0;
  };
  return {
    getLookCount: () => lookCount,
    rules: {
      getMoves: ({ cells, line }) =>
        line === null ? ordered.filter((cell) => canFill(cells, cell)) : [],
      getNextState: ({ cells, turn, moveCount }, cell) => {
        lookCount += 1;
        const next = cells.with(cell, turn);
        return {
          cells: next,
          turn: turn === 1 ? -1 : 1,
          moveCount: moveCount + 1,
          line: findLine(board, next, cell),
        };
      },
      // The player who moved last has the line. A win is worth 1, a little more the sooner it comes.
      getScore: ({ cells, line, turn, moveCount }) =>
        line === null ? 0 : -turn * (1 + (cells.length - moveCount) / cells.length),
      isMaximizing: ({ turn }) => turn === 1,
    },
  };
};
