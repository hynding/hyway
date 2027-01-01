import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { AdversarialRules } from "./AdversarialRules.js";
import type { RatedMove } from "./RatedMove.js";

/**
 * The best move when both players look `maxDepth` moves ahead and play their best; the first of
 * equally good ones. It looks at every state in reach: `getAlphaBetaMove` finds the same move sooner.
 */
export const getMinimaxMove = <State, Move>(
  state: State,
  maxDepth: number,
  rules: AdversarialRules<State, Move>,
): RatedMove<Move> => {
  assertWholeNumber(maxDepth, 0, "max depth");
  const moves = maxDepth === 0 ? [] : rules.getMoves(state);
  const isMaximizing = rules.isMaximizing(state);
  let best: { move: Move; score: number } | null = null;
  let visitCount = 1;
  for (const move of moves) {
    const reply = getMinimaxMove(rules.getNextState(state, move), maxDepth - 1, rules);
    visitCount += reply.visitCount;
    const { score } = reply;
    if (best === null || (isMaximizing ? score > best.score : score < best.score)) {
      best = { move, score };
    }
  }
  return best === null
    ? { move: null, score: rules.getScore(state), visitCount }
    : { ...best, visitCount };
};
