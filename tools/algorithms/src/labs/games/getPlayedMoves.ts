import { getListedNumbers } from "../../lab/getListedNumbers.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { createGameRules } from "./createGameRules.ts";
import { GAME_METHODS } from "./GAME_METHODS.ts";
import type { GamePosition } from "./GamePosition.ts";
import { getGameBoard } from "./getGameBoard.ts";
import type { PlayedMove } from "./PlayedMove.ts";

/** Plays moves until the game is over, or until it waits for one of yours. */
export const getPlayedMoves = (values: LabValues): PlayedMove[] => {
  const board = getGameBoard(values);
  const { rules, getLookCount } = createGameRules(board);
  const options = {
    rules,
    depth: getNumberValue(values, "depth"),
    playoutCount: getNumberValue(values, "playouts"),
    random: getValuesRandom(values),
  };
  const yours = getListedNumbers(values.moves);
  const getMove = (position: GamePosition, player: string): PlayedMove | null => {
    const before = getLookCount();
    const found = GAME_METHODS[player]?.getMove({ ...options, position });
    const cell = found === undefined ? (yours.shift() ?? null) : found.move;
    if (cell === null || !rules.getMoves(position).includes(cell)) return null;
    const lookCount = getLookCount() - before;
    const next = rules.getNextState(position, cell);
    const score = found === undefined ? null : Math.min(Math.max(found.score, -1), 1);
    return { position: next, cell, player, score, lookCount };
  };

  const cells = new Array<number>(board.width * board.height).fill(0);
  const start: GamePosition = { cells, turn: 1, moveCount: 0, line: null };
  const moves: PlayedMove[] = [
    { position: start, cell: null, player: "nobody", score: null, lookCount: 0 },
  ];
  let position = start;
  for (;;) {
    const { first = "", second = "" } = values;
    const move = getMove(position, position.turn === 1 ? first : second);
    if (move === null) return moves;
    moves.push(move);
    ({ position } = move);
  }
};
