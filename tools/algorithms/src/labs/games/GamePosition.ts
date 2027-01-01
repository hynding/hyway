/** How a game stands. Blue, which begins, is 1 and wants a high score; orange is -1. */
export interface GamePosition {
  /** The piece in each cell, row by row; 0 for none. */
  readonly cells: readonly number[];
  readonly turn: 1 | -1;
  readonly moveCount: number;
  /** The cells of the line that has won, or null while none has. */
  readonly line: readonly number[] | null;
}
