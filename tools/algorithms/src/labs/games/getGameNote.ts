import type { GamePosition } from "./GamePosition.ts";

/** In one sentence, how a game stands. `player` is who is to move. */
export const getGameNote = ({ cells, line, turn }: GamePosition, player: string): string => {
  if (line !== null) return `${turn === 1 ? "Orange" : "Blue"} has won.`;
  if (!cells.includes(0)) return "A draw: the board is full.";
  const colour = turn === 1 ? "Blue" : "Orange";
  return player === "you" ? `${colour} is yours: it is your turn.` : `${colour} is to move.`;
};
