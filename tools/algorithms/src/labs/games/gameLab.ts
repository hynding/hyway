import { getRequiredItem, type Vector } from "hyway/core";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SCENE, SETTINGS } from "./constants.ts";
import { createGameRules } from "./createGameRules.ts";
import { GAME_METHODS } from "./GAME_METHODS.ts";
import { getCellLayout } from "./getCellLayout.ts";
import { getGameBoard } from "./getGameBoard.ts";
import { getGameMarks } from "./getGameMarks.ts";
import { getGameNote } from "./getGameNote.ts";
import { getPlayedMoves } from "./getPlayedMoves.ts";

/** The two players, blue first. */
const getPlayers = ({ first = "", second = "" }: LabValues): [string, string] => [first, second];

/** Puts your piece in the pressed cell, or in its column, when it is your turn. */
const getPressed = (values: LabValues, place: Vector): LabValues => {
  const board = getGameBoard(values);
  const pressed = getCellLayout(board).findCell(place);
  const { position } = getRequiredItem(getPlayedMoves(values).slice(-1), 0);
  const [first, second] = getPlayers(values);
  const isYours = (position.turn === 1 ? first : second) === "you";
  if (pressed === null || !isYours) return values;
  const { rules } = createGameRules(board);
  const cell = rules
    .getMoves(position)
    .find((open) =>
      board.falls === "drop" ? open % board.width === pressed % board.width : open === pressed,
    );
  return cell === undefined ? values : { ...values, moves: `${values.moves ?? ""} ${cell}`.trim() };
};

const getRun = (values: LabValues): LabRun => {
  const board = getGameBoard(values);
  const moves = getPlayedMoves(values);
  const [first, second] = getPlayers(values);
  return {
    stepName: "move",
    lastStep: moves.length - 1,
    getFrame: (step) => {
      const move = getRequiredItem(moves, step);
      const next = move.position.turn === 1 ? first : second;
      return {
        note: getGameNote(move.position, next),
        marks: getGameMarks(board, move),
        facts: [
          ["Blue", GAME_METHODS[first]?.label ?? "you"],
          ["Orange", GAME_METHODS[second]?.label ?? "you"],
        ],
        table: {
          caption: "How each move was found",
          head: ["Move", "Looked at", "Expects"],
          rows: moves
            .slice(1, step + 1)
            .map(({ player, lookCount, score }, index) => [
              `${index + 1}. ${GAME_METHODS[player]?.label ?? "you"}`,
              score === null ? "–" : getReadableNumber(lookCount),
              score === null ? "–" : getReadableNumber(score),
            ]),
        },
      };
    },
  };
};

/** Searches for the best move against someone who wants the opposite. */
export const gameLab: Lab = {
  id: "games",
  title: "Play to win",
  section: "Search and optimization",
  summary:
    "Two players who want the opposite. Minimax looks at every way a game can go on, alpha–beta pruning leaves out what cannot matter and finds the same move, and Monte Carlo tree search plays games out at random. Expects is 1 when blue is sure to win and −1 when orange is.",
  size: SCENE,
  settings: SETTINGS,
  pressing: {
    hint: "Choose “you” for a colour, then press a cell to play.",
    reach: 60,
    getPressed,
  },
  getSources: (values) => [
    ...new Set(getPlayers(values).flatMap((player) => GAME_METHODS[player]?.sources ?? [])),
  ],
  getRun,
};
