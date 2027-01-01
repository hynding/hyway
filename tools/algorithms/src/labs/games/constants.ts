import type { LabSetting } from "../../lab/LabSetting.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import { SEED_SETTING } from "../../lab/SEED_SETTING.ts";
import type { GameBoard } from "./GameBoard.ts";

export const SCENE = { width: 560, height: 480 };
export const MARGIN = 30;

/** The boards to play on. */
export const BOARDS: Readonly<Record<"three" | "four", GameBoard>> = {
  three: { width: 3, height: 3, lineLength: 3, falls: "stay" },
  four: { width: 7, height: 6, lineLength: 4, falls: "drop" },
};

const PLAYERS = [
  ["you", "you"],
  ["alpha-beta", "alpha–beta pruning"],
  ["minimax", "minimax"],
  ["monte-carlo", "Monte Carlo tree search"],
] as const;

const isLookingAhead = ({ first = "", second = "" }: LabValues): boolean =>
  [first, second].some((player) => player === "alpha-beta" || player === "minimax");

export const SETTINGS: readonly LabSetting[] = [
  {
    kind: "choice",
    id: "board",
    label: "Board",
    start: "three",
    choices: [
      ["three", "Three in a row"],
      ["four", "Four in a row, dropped in"],
    ],
  },
  { kind: "choice", id: "first", label: "Blue begins", start: "monte-carlo", choices: PLAYERS },
  { kind: "choice", id: "second", label: "Orange", start: "alpha-beta", choices: PLAYERS },
  {
    kind: "range",
    id: "depth",
    label: "Moves ahead",
    min: 1,
    max: 5,
    step: 1,
    start: "4",
    isUsed: isLookingAhead,
  },
  {
    kind: "range",
    id: "playouts",
    label: "Games played out",
    min: 50,
    max: 1500,
    step: 50,
    start: "500",
    isUsed: ({ first, second }) => first === "monte-carlo" || second === "monte-carlo",
  },
  {
    ...SEED_SETTING,
    isUsed: ({ first, second }) => first === "monte-carlo" || second === "monte-carlo",
  },
  { kind: "drawn", id: "moves", pattern: /^[\d ]*$/u, start: "" },
];
