import {
  type AdversarialRules,
  getAlphaBetaMove,
  getMinimaxMove,
  getMonteCarloMove,
  type RatedMove,
} from "hyway/core";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { GamePosition } from "./GamePosition.ts";

/** What a method has to go by when it is its turn. */
interface Turn {
  readonly position: GamePosition;
  readonly rules: AdversarialRules<GamePosition, number>;
  readonly depth: number;
  readonly playoutCount: number;
  readonly random: () => number;
}

interface GameMethod extends LabMethod {
  readonly getMove: (turn: Turn) => RatedMove<number>;
}

/** The ways to find a move. */
export const GAME_METHODS: Readonly<Record<string, GameMethod>> = {
  "alpha-beta": {
    label: "alpha–beta pruning",
    sources: ["search/adversarial/getAlphaBetaMove"],
    getMove: ({ position, depth, rules }) => getAlphaBetaMove(position, depth, rules),
  },
  minimax: {
    label: "minimax",
    sources: ["search/adversarial/getMinimaxMove"],
    getMove: ({ position, depth, rules }) => getMinimaxMove(position, depth, rules),
  },
  "monte-carlo": {
    label: "Monte Carlo tree search",
    sources: ["search/adversarial/getMonteCarloMove"],
    getMove: ({ position, rules, playoutCount, random }) =>
      getMonteCarloMove(position, { rules, options: { playoutCount } }, random),
  },
};
