import type { LabValues } from "../../lab/LabValues.ts";
import { BOARDS } from "./constants.ts";
import type { GameBoard } from "./GameBoard.ts";

/** The board that a lab's settings say. */
export const getGameBoard = ({ board }: LabValues): GameBoard =>
  board === "four" ? BOARDS.four : BOARDS.three;
