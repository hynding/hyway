import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { AdversarialRules } from "./AdversarialRules.js";
import type { RatedMove } from "./RatedMove.js";

/** The scores still worth finding: each player already has a move elsewhere that gives its end. */
interface ScoreWindow {
  low: number;
  high: number;
}

const getMoveInWindow = <State, Move>(
  place: { state: State; depth: number },
  { low, high }: ScoreWindow,
  rules: AdversarialRules<State, Move>,
): RatedMove<Move> => {
  const { state, depth } = place;
  const moves = depth === 0 ? [] : rules.getMoves(state);
  const isMaximizing = rules.isMaximizing(state);
  const window = { low, high };
  let best: { move: Move; score: number } | null = null;
  let visitCount = 1;
  for (const move of moves) {
    const next = { state: rules.getNextState(state, move), depth: depth - 1 };
    const reply = getMoveInWindow(next, window, rules);
    visitCount += reply.visitCount;
    const { score } = reply;
    if (best === null || (isMaximizing ? score > best.score : score < best.score)) {
      best = { move, score };
    }
    if (isMaximizing) window.low = Math.max(window.low, score);
    else window.high = Math.min(window.high, score);
    if (window.low >= window.high) break;
  }
  return best === null
    ? { move: null, score: rules.getScore(state), visitCount }
    : { ...best, visitCount };
};

/**
 * Alpha–beta pruning: the move `getMinimaxMove` finds, without looking at replies that cannot change
 * it. The better the order of the moves the rules give, the more it leaves out.
 */
export const getAlphaBetaMove = <State, Move>(
  state: State,
  maxDepth: number,
  rules: AdversarialRules<State, Move>,
): RatedMove<Move> => {
  assertWholeNumber(maxDepth, 0, "max depth");
  return getMoveInWindow({ state, depth: maxDepth }, { low: -Infinity, high: Infinity }, rules);
};
